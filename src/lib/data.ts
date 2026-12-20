import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import type { AppData, ClassSlot, Course, Profile, StudyEvent, Task, Term } from '@/types';
import { sampleData } from './sample';
import { createAdminClient, createUserClient, supabaseReady } from './supabase/server';

const hm = (t: string) => t.slice(0, 5); // Postgres time -> HH:mm
const iso = (t: string) => new Date(t).toISOString();

/** ข้อมูลทั้งหมดของภาคเรียนปัจจุบัน ปริมาณต่อภาคเรียนน้อยพอที่จะโหลดครั้งเดียวแล้วใช้ร่วมกันทุกหน้า */
export const getAppData = cache(async (): Promise<AppData> => {
  await connection(); // ข้อมูลอิงเวลาปัจจุบัน ห้าม prerender ตอน build
  if (!supabaseReady) return sampleData();
  const db = await createUserClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return sampleData();

  const loadProfile = () => db.from('studyflow_profiles').select('*').eq('id', auth.user.id).maybeSingle();
  const [first, terms] = await Promise.all([
    loadProfile(),
    db.from('studyflow_academic_terms').select('*').order('starts_on', { ascending: false }),
  ]);
  let profileRow = first;
  // บัญชีที่สมัครจากเว็บอื่นในโปรเจกต์เดียวกัน หรือเคยลบข้อมูล StudyFlow ไปแล้ว จะยังไม่มีโปรไฟล์ จึงสร้างให้ตอนเข้าใช้
  if (!profileRow.data && !profileRow.error) {
    const name = String(auth.user.user_metadata?.full_name ?? '').slice(0, 80);
    const { error } = await createAdminClient().from('studyflow_profiles').upsert({ id: auth.user.id, full_name: name }, { ignoreDuplicates: true });
    if (!error) profileRow = await loadProfile();
  }
  const baseError = profileRow.error ?? terms.error;
  if (baseError || !profileRow.data) throw new Error(`load failed: ${baseError?.message ?? 'no profile'}`);

  const { read_notifications, ...p } = profileRow.data;
  const profile: Profile = {
    ...p,
    email: auth.user.email ?? '',
    summary_time: hm(p.summary_time),
    quiet_start: p.quiet_start && hm(p.quiet_start),
    quiet_end: p.quiet_end && hm(p.quiet_end),
  };
  const allTerms = terms.data as Term[];
  const term = allTerms.find((t) => t.is_current) ?? allTerms[0] ?? null;
  const base = { now: new Date().toISOString(), signedIn: true, profile, terms: allTerms, term, read: read_notifications as string[] };
  if (!term) return { ...base, courses: [], slots: [], tasks: [], events: [] };

  const [courses, tasks, events] = await Promise.all([
    db.from('studyflow_courses').select('*, slots:studyflow_class_schedules(*)').eq('term_id', term.id).order('code'),
    db.from('studyflow_tasks').select('*, subtasks:studyflow_subtasks(*)').eq('term_id', term.id).order('due_at'),
    db.from('studyflow_events').select('*').eq('term_id', term.id).order('starts_at'),
  ]);
  const error = courses.error ?? tasks.error ?? events.error;
  if (error) throw new Error(`load failed: ${error.message}`);

  const courseRows = courses.data as (Course & { slots: ClassSlot[] })[];
  return {
    ...base,
    courses: courseRows.map(({ slots: _s, ...c }) => c),
    slots: courseRows.flatMap((c) => c.slots.map((s) => ({ ...s, starts_at: hm(s.starts_at), ends_at: hm(s.ends_at) }))),
    tasks: (tasks.data as Task[]).map((t) => ({
      ...t,
      due_at: iso(t.due_at),
      submitted_at: t.submitted_at && iso(t.submitted_at),
      assigned_on: t.assigned_on ?? '',
      subtasks: [...t.subtasks].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    })),
    events: (events.data as StudyEvent[]).map((e) => ({ ...e, starts_at: iso(e.starts_at), ends_at: iso(e.ends_at) })),
  };
});
