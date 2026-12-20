import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import type { AppData, ClassSlot, Course, Task, Term } from '@/types';
import { sampleData } from './sample';
import { createUserClient, supabaseReady } from './supabase/server';

/** ข้อมูลทั้งหมดของภาคเรียนปัจจุบัน ปริมาณต่อภาคเรียนน้อยพอที่จะโหลดครั้งเดียวแล้วใช้ร่วมกันทุกหน้า */
export const getAppData = cache(async (): Promise<AppData> => {
  await connection(); // ข้อมูลอิงเวลาปัจจุบัน ห้าม prerender ตอน build
  if (!supabaseReady) return sampleData();
  const db = await createUserClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return sampleData();

  const [profile, terms, notifications] = await Promise.all([
    db.from('studyflow_profiles').select('*').eq('id', auth.user.id).single(),
    db.from('studyflow_academic_terms').select('*').order('starts_on', { ascending: false }),
    db.from('studyflow_notifications').select('*').order('created_at', { ascending: false }).limit(50),
  ]);
  const baseError = profile.error ?? terms.error ?? notifications.error;
  if (baseError) throw new Error(`load failed: ${baseError.message}`);

  const allTerms = terms.data as Term[];
  const term = allTerms.find((t) => t.is_current) ?? allTerms[0] ?? null;
  const base = {
    user: { id: auth.user.id, email: auth.user.email ?? '' },
    now: new Date().toISOString(),
    profile: profile.data,
    terms: allTerms,
    term,
    notifications: notifications.data ?? [],
  };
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
    courses: courseRows,
    slots: courseRows.flatMap((c) => c.slots),
    tasks: (tasks.data as Task[]).map((t) => ({
      ...t,
      subtasks: [...t.subtasks].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    })),
    events: events.data ?? [],
  };
});
