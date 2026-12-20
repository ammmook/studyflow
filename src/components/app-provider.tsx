'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { saveProfile, saveReminders, saveRead } from '@/actions/account';
import { removeItem, saveCourse, saveEvent, saveSlot, saveTask, saveTerm, setCurrentTerm, addSubtask, setSubtaskDone } from '@/actions/study';
import type { Result } from '@/actions/session';
import { FormHost, type FormRequest } from '@/components/forms/form-host';
import { Icon } from '@/components/ui/icon';
import { toLocal } from '@/lib/date';
import { notificationsFor } from '@/lib/study';
import type { AppData, Notification, Profile, StudyEvent, Task, TaskStatus } from '@/types';

type Toast = { id: number; text: string; undo?: () => void };
type Collection = 'terms' | 'courses' | 'slots' | 'tasks' | 'events';
type Row<K extends Collection> = AppData[K][number];

type AppContext = {
  data: AppData;
  /** ยังไม่เข้าสู่ระบบ ดูข้อมูลตัวอย่างได้แต่แก้ไม่ได้ */
  guest: boolean;
  notifications: (Notification & { read: boolean })[];
  markRead: (ids: string[]) => void;
  now: string;
  /** YYYY-MM-DD ตามเขตเวลาของผู้ใช้ */
  today: string;
  openForm: (form: FormRequest) => void;
  toast: (text: string, undo?: () => void) => void;
  /** แทนที่แถวที่มี id เดียวกัน ถ้าไม่มีก็เพิ่มใหม่ */
  put: <K extends Collection>(key: K, row: Row<K>) => void;
  remove: (key: Collection, id: string) => void;
  patch: (change: { profile: Profile }) => void;
  setTerm: (id: string) => void;
  setTaskStatus: (task: Task, status: TaskStatus) => void;
};

const Context = createContext<AppContext | null>(null);

export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

const KIND = { terms: 'term', courses: 'course', slots: 'slot', tasks: 'task', events: 'event' } as const;
const REMIND_KEYS = [
  'email_enabled', 'remind_days', 'remind_hours', 'remind_overdue', 'remind_exam', 'remind_busy',
  'daily_summary', 'weekly_summary', 'summary_time', 'quiet_start', 'quiet_end',
] as const satisfies readonly (keyof Profile)[];

/** บันทึกแถวเดียวลงฐานข้อมูล prev = แถวเดิมในหน้าจอ ไม่มี = เพิ่มใหม่ */
async function persist(key: Collection, row: Row<Collection>, prev: Row<Collection> | undefined, tz: string): Promise<Result> {
  const termId = prev ? null : (row as { term_id: string }).term_id;
  switch (key) {
    case 'terms': return saveTerm(row.id, row as never, !prev);
    case 'courses': return saveCourse(row.id, row as never, termId);
    case 'slots': return saveSlot(row.id, row as never, !prev);
    case 'events': {
      const e = row as StudyEvent;
      return saveEvent(e.id, { ...e, start: toLocal(e.starts_at, tz), end: toLocal(e.ends_at, tz) }, termId);
    }
    case 'tasks': {
      const t = row as Task, before = new Map(((prev as Task | undefined)?.subtasks ?? []).map((s) => [s.id, s]));
      const saved = await saveTask(t.id, { ...t, course_id: t.course_id ?? '', due: toLocal(t.due_at, tz) }, termId);
      if (saved.error) return saved;
      for (const s of t.subtasks) {
        const old = before.get(s.id);
        const r = !old ? await addSubtask(t.id, s.id, s.title, s.done) : old.done !== s.done ? await setSubtaskDone(s.id, s.done) : {};
        if (r.error) return r;
        before.delete(s.id);
      }
      for (const id of before.keys()) {
        const r = await removeItem('subtask', id);
        if (r.error) return r;
      }
      return {};
    }
  }
}

/**
 * ที่เก็บข้อมูลของทุกหน้าในแอป แก้บนหน้าจอทันทีแล้วบันทึกลงฐานข้อมูลตามลำดับ
 * ถ้าบันทึกไม่สำเร็จจะแจ้งผลและโหลดข้อมูลจริงกลับมาแทน
 */
export function AppProvider({ initial, children }: { initial: AppData; children: ReactNode }) {
  const [data, setData] = useState(initial);
  // Server Action ทำให้เลย์เอาต์ส่งข้อมูลชุดใหม่มา ใช้ชุดนั้นแทนทันที
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) { setSeen(initial); setData(initial); }
  const latest = useRef(data);
  useEffect(() => { latest.current = data; }, [data]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [now, setNow] = useState(initial.now);
  const [form, setForm] = useState<FormRequest | null>(null);
  const [toastItem, setToast] = useState<Toast | null>(null);
  const guest = !data.signedIn;
  const router = useRouter();
  const path = usePathname();

  /** ทุกการแก้ไขผ่านตรงนี้ ผู้เยี่ยมชมจะถูกพาไปเข้าสู่ระบบแทน */
  const blocked = useCallback(() => {
    if (latest.current.signedIn) return false;
    router.push(`/login?need=1&next=${encodeURIComponent(path)}`);
    return true;
  }, [router, path]);

  /** งานบันทึกทำทีละรายการตามลำดับ เพื่อให้ภาคเรียนถูกสร้างก่อนรายวิชาที่อยู่ในนั้น */
  const save = useCallback((job: () => Promise<Result>) => {
    queue.current = queue.current.then(async () => {
      const result = await job().catch((): Result => ({ error: 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' }));
      if (!result.error) return;
      setToast({ id: Date.now(), text: result.error });
      router.refresh();
    });
  }, [router]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toISOString()), 60_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!toastItem) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toastItem]);

  // ปิดข้อความแจ้งผลก่อนเปิดฟอร์ม ไม่ให้บังปุ่มบันทึก
  const openForm = useCallback((request: FormRequest) => { if (blocked()) return; setToast(null); setForm(request); }, [blocked]);
  const toast = useCallback((text: string, undo?: () => void) => { if (latest.current.signedIn) setToast({ id: Date.now(), text, undo }); }, []);

  const put = useCallback(<K extends Collection>(key: K, row: Row<K>) => {
    if (blocked()) return;
    const prev = (latest.current[key] as Row<K>[]).find((r) => r.id === row.id);
    const tz = latest.current.profile.timezone;
    setData((d) => {
      const rows = d[key] as Row<K>[];
      const exists = rows.some((r) => r.id === row.id);
      return { ...d, [key]: exists ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row] };
    });
    save(() => persist(key, row, prev, tz));
  }, [blocked, save]);

  const remove = useCallback((key: Collection, id: string) => {
    if (blocked()) return;
    save(() => removeItem(KIND[key], id));
    setData((d) => {
      const next = { ...d, [key]: (d[key] as { id: string }[]).filter((r) => r.id !== id) };
      if (key === 'courses') {
        next.slots = d.slots.filter((s) => s.course_id !== id);
        next.tasks = d.tasks.map((t) => (t.course_id === id ? { ...t, course_id: null } : t));
      }
      if (key === 'terms') {
        const gone = new Set(d.courses.filter((c) => c.term_id === id).map((c) => c.id));
        next.courses = d.courses.filter((c) => c.term_id !== id);
        next.slots = d.slots.filter((s) => !gone.has(s.course_id));
        next.tasks = d.tasks.filter((t) => t.term_id !== id);
        next.events = d.events.filter((e) => e.term_id !== id);
        if (d.term?.id === id) next.term = next.terms[0] ?? null;
      }
      return next;
    });
  }, [blocked, save]);

  const patch = useCallback((change: { profile: Profile }) => {
    if (blocked()) return;
    const old = latest.current.profile, next = change.profile;
    setData((d) => ({ ...d, profile: next }));
    if (next.full_name !== old.full_name || next.timezone !== old.timezone || next.avatar !== old.avatar)
      save(() => saveProfile({ full_name: next.full_name, timezone: next.timezone as never, avatar: next.avatar }));
    if (REMIND_KEYS.some((k) => JSON.stringify(next[k]) !== JSON.stringify(old[k])))
      save(() => saveReminders(Object.fromEntries(REMIND_KEYS.map((k) => [k, next[k]])) as never));
  }, [blocked, save]);
  const markRead = useCallback((ids: string[]) => {
    if (blocked()) return;
    const read = [...new Set([...latest.current.read, ...ids])].slice(-500);
    setData((d) => ({ ...d, read }));
    save(() => saveRead(read));
  }, [blocked, save]);
  const setTerm = useCallback((id: string) => {
    setData((d) => ({ ...d, term: d.terms.find((t) => t.id === id) ?? d.term }));
    if (latest.current.signedIn) save(() => setCurrentTerm(id));
  }, [save]);

  const setTaskStatus = useCallback((task: Task, status: TaskStatus) => {
    const finished = status === 'done' || status === 'submitted';
    put('tasks', { ...task, status, submitted_at: finished ? (task.submitted_at ?? new Date().toISOString()) : null });
    if (finished) toast(`“${task.title}” เสร็จแล้ว`, () => put('tasks', task));
  }, [put, toast]);

  // แต่ละหน้าเห็นเฉพาะข้อมูลของภาคเรียนที่เลือก
  const visible = useMemo<AppData>(() => {
    const id = data.term?.id;
    const courses = data.courses.filter((c) => c.term_id === id);
    const ids = new Set(courses.map((c) => c.id));
    return {
      ...data, courses,
      slots: data.slots.filter((s) => ids.has(s.course_id)),
      tasks: data.tasks.filter((t) => t.term_id === id).sort((a, b) => a.due_at.localeCompare(b.due_at)),
      events: data.events.filter((e) => e.term_id === id),
    };
  }, [data]);

  const notifications = useMemo(() => {
    const read = new Set(visible.read);
    return notificationsFor(visible, now).map((n) => ({ ...n, read: read.has(n.id) }));
  }, [visible, now]);

  const value = useMemo<AppContext>(() => ({
    data: visible, guest, notifications, markRead, now, today: toLocal(now, data.profile.timezone).slice(0, 10),
    openForm, toast, put, remove, patch, setTerm, setTaskStatus,
  }), [visible, guest, notifications, markRead, now, data.profile.timezone, openForm, toast, put, remove, patch, setTerm, setTaskStatus]);

  return (
    <Context.Provider value={value}>
      {children}
      <FormHost request={form} onClose={() => setForm(null)} />
      <div className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-6" role="status">
        {toastItem && (
          <div key={toastItem.id} className="sf-toast sf-toast-in pointer-events-auto">
            <span className="sf-toast-icon"><Icon name="check-circle" /></span>
            <span className="sf-toast-msg">{toastItem.text}</span>
            {toastItem.undo && (
              <button type="button" className="sf-toast-action" onClick={() => { toastItem.undo!(); setToast(null); }}>เลิกทำ</button>
            )}
            <button type="button" className="sf-toast-close" aria-label="ปิด" onClick={() => setToast(null)}><Icon name="x" size={16} /></button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
