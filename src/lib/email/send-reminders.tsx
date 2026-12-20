import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { render } from '@react-email/components';
import nodemailer from 'nodemailer';
import { relativeDue } from '@/lib/date';
import { inQuietHours, reminderBucket } from '../reminder-rules';
import type { Profile } from '@/types';
import { ReminderEmail } from './reminder-email';

type OpenTask = { id: string; user_id: string; title: string; due_at: string; course: { name: string } | null };
type Due = { task: OpenTask; bucket: number };

const DAY_MS = 86_400_000;
const PAGE = 1000;

/** เตือนย้อนหลังไม่เกิน 14 วัน เพื่อไม่ให้งานเก่าที่ถูกลืมส่งอีเมลออกมาทีเดียวจำนวนมาก */
async function loadOpenTasks(db: SupabaseClient, now: string): Promise<OpenTask[]> {
  const from = new Date(Date.parse(now) - 14 * DAY_MS).toISOString();
  const to = new Date(Date.parse(now) + 31 * DAY_MS).toISOString();
  const all: OpenTask[] = [];
  for (let page = 0; ; page++) {
    const { data, error } = await db
      .from('studyflow_tasks')
      .select('id, user_id, title, due_at, course:studyflow_courses(name)')
      .not('status', 'in', '(submitted,done)')
      .gte('due_at', from).lte('due_at', to)
      .order('id').range(page * PAGE, (page + 1) * PAGE - 1);
    if (error) throw new Error(error.message);
    all.push(...(data as unknown as OpenTask[]));
    if (data.length < PAGE) return all;
  }
}

/** คืนผลการส่งอีเมลของผู้ใช้คนนี้: ฉบับเดียวต่อรอบ ถ้าไม่มีอะไรต้องส่งก็เป็น 0 ทั้งคู่ */
async function remindUser(db: SupabaseClient, p: Profile, tasks: OpenTask[], now: string): Promise<{ sent: number; failed: number }> {
  const none = { sent: 0, failed: 0 };
  const due = tasks
    .map((task) => ({ task, bucket: reminderBucket(task.due_at, now, p) }))
    .filter((d): d is Due => d.bucket !== null);
  if (!due.length) return none;

  // unique (task_id, due_at, days_before) เป็นตัวกันส่งซ้ำ: ได้กลับมาเฉพาะแถวที่เพิ่งเพิ่มจริง
  const { data: fresh, error } = await db
    .from('studyflow_reminders')
    .upsert(
      due.map((d) => ({
        user_id: p.id, task_id: d.task.id, due_at: d.task.due_at, days_before: d.bucket,
        email_status: p.email_enabled ? 'pending' : 'skipped',
      })),
      { onConflict: 'task_id,due_at,days_before', ignoreDuplicates: true },
    )
    .select('id, task_id');
  if (error) throw new Error(error.message);

  const freshTasks = new Set(fresh.map((r) => r.task_id));
  const news = due.filter((d) => freshTasks.has(d.task.id));
  if (news.length) {
    const { error: e } = await db.from('studyflow_notifications').insert(
      news.map(({ task, bucket }) => {
        const when = relativeDue(task.due_at, now, p.timezone);
        return {
          user_id: p.id, task_id: task.id, kind: bucket < 0 ? 'overdue' : 'due',
          title: bucket < 0 ? `${task.title} เลยกำหนดแล้ว` : `${task.title} ใกล้ครบกำหนด`,
          body: [task.course?.name, `กำหนดส่ง ${when}`].filter(Boolean).join(' '),
        };
      }),
    );
    if (e) throw new Error(e.message);
  }
  if (!p.email_enabled) return none;

  // รวมรายการที่ส่งไม่สำเร็จในรอบก่อน แล้วส่งเป็นอีเมลฉบับเดียว
  const { data: unsent, error: e2 } = await db
    .from('studyflow_reminders').select('id, task_id')
    .eq('user_id', p.id).in('email_status', ['pending', 'failed']).in('task_id', due.map((d) => d.task.id));
  if (e2) throw new Error(e2.message);
  if (!unsent.length) return none;

  const ids = new Set(unsent.map((r) => r.task_id));
  const ok = await sendEmail(db, p, due.filter((d) => ids.has(d.task.id)), now);
  const { error: e3 } = await db.from('studyflow_reminders')
    .update({ email_status: ok ? 'sent' : 'failed' }).in('id', unsent.map((r) => r.id));
  if (e3) throw new Error(e3.message);
  return ok ? { sent: 1, failed: 0 } : { sent: 0, failed: 1 };
}

async function sendEmail(db: SupabaseClient, p: Profile, due: Due[], now: string): Promise<boolean> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ''); // Google แสดงรหัสเป็น 4 กลุ่มคั่นเว้นวรรค วางมาทั้งอย่างนั้นก็ใช้ได้
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  if (!user || !pass) {
    console.error('GMAIL_USER / GMAIL_APP_PASSWORD is not configured');
    return false;
  }
  const { data } = await db.auth.admin.getUserById(p.id);
  if (!data.user?.email) return false;
  const items = due.map(({ task, bucket }) => ({
    title: task.title, course: task.course?.name ?? '', due: relativeDue(task.due_at, now, p.timezone),
    overdue: bucket < 0, url: `${siteUrl}/tasks?open=${task.id}`,
  }));
  try {
    // Gmail เขียนที่อยู่ผู้ส่งทับเป็นบัญชีที่ล็อกอินเสมอ จึงตั้งชื่อผู้ส่งได้อย่างเดียว
    await nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }).sendMail({
      from: `StudyFlow <${user}>`,
      to: data.user.email,
      subject: items.length === 1 ? `${items[0].title} ${items[0].overdue ? 'เลยกำหนดแล้ว' : `กำหนดส่ง ${items[0].due}`}` : `มีงานที่ต้องดู ${items.length} งาน`,
      html: await render(<ReminderEmail name={p.full_name} items={items} siteUrl={siteUrl} />),
    });
    return true;
  } catch (e) {
    console.error('reminder email failed', e instanceof Error ? e.message : e);
    return false;
  }
}

export async function sendReminders(db: SupabaseClient, now = new Date().toISOString()) {
  const tasks = await loadOpenTasks(db, now);
  const byUser = Map.groupBy(tasks, (t) => t.user_id);
  const ids = [...byUser.keys()];
  let sent = 0, failed = 0;

  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await db.from('studyflow_profiles').select('*').in('id', ids.slice(i, i + 100));
    if (error) throw new Error(error.message);
    for (const p of data as Profile[]) {
      if (inQuietHours(now, p)) continue;
      try {
        const r = await remindUser(db, p, byUser.get(p.id)!, now);
        sent += r.sent;
        failed += r.failed;
      } catch (e) {
        failed++; // ผู้ใช้คนหนึ่งพลาดต้องไม่หยุดคนที่เหลือ
        console.error('reminder failed for a user', e instanceof Error ? e.message : e);
      }
    }
  }
  return { sent, failed };
}
