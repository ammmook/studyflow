'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FormHost, type FormRequest } from '@/components/forms/form-host';
import { Icon } from '@/components/ui/icon';
import { toLocal } from '@/lib/date';
import { isSignedIn, useSignedIn } from '@/lib/session';
import { notificationsFor } from '@/lib/study';
import type { AppData, Notification, Task, TaskStatus } from '@/types';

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
  patch: (change: Partial<AppData>) => void;
  setTerm: (id: string) => void;
  setTaskStatus: (task: Task, status: TaskStatus) => void;
};

const Context = createContext<AppContext | null>(null);

export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

/**
 * ที่เก็บข้อมูลของทุกหน้าในแอป ตอนนี้เก็บในหน่วยความจำของเบราว์เซอร์ รีเฟรชแล้วกลับเป็นข้อมูลตัวอย่าง
 * เมื่อเชื่อมฐานข้อมูล ให้เปลี่ยน put / remove / patch ให้เรียก Server Actions โดยหน้าอื่นไม่ต้องแก้
 */
export function AppProvider({ initial, children }: { initial: AppData; children: ReactNode }) {
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(initial.now);
  const [form, setForm] = useState<FormRequest | null>(null);
  const [toastItem, setToast] = useState<Toast | null>(null);
  const guest = !useSignedIn();
  const router = useRouter();
  const path = usePathname();

  /** ทุกการแก้ไขผ่านตรงนี้ ผู้เยี่ยมชมจะถูกพาไปเข้าสู่ระบบแทน */
  const blocked = useCallback(() => {
    if (isSignedIn()) return false;
    router.push(`/login?need=1&next=${encodeURIComponent(path)}`);
    return true;
  }, [router, path]);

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
  const toast = useCallback((text: string, undo?: () => void) => { if (isSignedIn()) setToast({ id: Date.now(), text, undo }); }, []);

  const put = useCallback(<K extends Collection>(key: K, row: Row<K>) => {
    if (blocked()) return;
    setData((d) => {
      const rows = d[key] as Row<K>[];
      const exists = rows.some((r) => r.id === row.id);
      return { ...d, [key]: exists ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row] };
    });
  }, [blocked]);

  const remove = useCallback((key: Collection, id: string) => {
    if (blocked()) return;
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
  }, [blocked]);

  const patch = useCallback((change: Partial<AppData>) => { if (!blocked()) setData((d) => ({ ...d, ...change })); }, [blocked]);
  const markRead = useCallback((ids: string[]) => { if (!blocked()) setData((d) => ({ ...d, read: [...new Set([...d.read, ...ids])] })); }, [blocked]);
  const setTerm = useCallback((id: string) => {
    setData((d) => ({ ...d, term: d.terms.find((t) => t.id === id) ?? d.term }));
  }, []);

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
