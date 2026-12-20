'use server';

import { z } from 'zod';
import { toUtc } from '@/lib/date';
import {
  courseSchema, eventSchema, id, localDateTime, slotSchema, subtaskTitle, taskSchema, taskStatus, termSchema,
  type CourseInput, type EventInput, type SlotInput, type TaskInput, type TermInput,
} from '@/lib/validations';
import { mutate, type Result } from './session';

type Db = Parameters<Parameters<typeof mutate>[2]>[0];
const NO_TERM = 'สร้างภาคเรียนก่อนเพิ่มรายการ';
const recordId = id.nullable();

async function timezone(db: Db, userId: string): Promise<string> {
  const { data } = await db.from('studyflow_profiles').select('timezone').eq('id', userId).single();
  return data?.timezone ?? 'Asia/Bangkok';
}
async function currentTermId(db: Db): Promise<string | null> {
  const { data } = await db
    .from('studyflow_academic_terms').select('id')
    .order('is_current', { ascending: false }).order('starts_on', { ascending: false }).limit(1);
  return data?.[0]?.id ?? null;
}

/** แก้ไขเมื่อมี id ไม่มีก็เพิ่มแถวใหม่ */
const save = (db: Db, table: string, rowId: string | null, row: object, insertOnly: object = {}) =>
  rowId ? db.from(table).update(row).eq('id', rowId) : db.from(table).insert({ ...row, ...insertOnly });

export async function saveTerm(rowId: string | null, input: TermInput): Promise<Result> {
  return mutate(z.object({ rowId: recordId, v: termSchema }), { rowId, v: input }, async (db, { rowId, v }) => {
    const table = 'studyflow_academic_terms';
    const { data, error } = rowId
      ? await db.from(table).update(v).eq('id', rowId).select('id').single()
      : await db.from(table).insert(v).select('id').single();
    if (error?.code === '23505') return { error: 'มีภาคเรียนนี้อยู่แล้ว เลือกปีหรือภาคเรียนอื่น' };
    if (error || rowId) return { error };
    return db.rpc('studyflow_set_current_term', { p_term_id: data.id });
  });
}
export async function setCurrentTerm(termId: string): Promise<Result> {
  return mutate(id, termId, async (db, v) => db.rpc('studyflow_set_current_term', { p_term_id: v }));
}

export async function saveCourse(rowId: string | null, input: CourseInput): Promise<Result> {
  return mutate(z.object({ rowId: recordId, v: courseSchema }), { rowId, v: input }, async (db, { rowId, v }) => {
    if (rowId) return save(db, 'studyflow_courses', rowId, v);
    const term_id = await currentTermId(db);
    return term_id ? save(db, 'studyflow_courses', null, v, { term_id }) : { error: NO_TERM };
  });
}

export async function saveSlot(rowId: string | null, input: SlotInput): Promise<Result> {
  return mutate(z.object({ rowId: recordId, v: slotSchema }), { rowId, v: input }, async (db, { rowId, v }) =>
    save(db, 'studyflow_class_schedules', rowId, v));
}

export async function saveTask(rowId: string | null, input: TaskInput): Promise<Result> {
  return mutate(z.object({ rowId: recordId, v: taskSchema }), { rowId, v: input }, async (db, { rowId, v }, userId) => {
    const { due, course_id, ...rest } = v;
    const row = { ...rest, course_id: course_id || null, due_at: toUtc(due, await timezone(db, userId)) };
    if (rowId) return save(db, 'studyflow_tasks', rowId, row);
    const term_id = await currentTermId(db);
    return term_id ? save(db, 'studyflow_tasks', null, row, { term_id }) : { error: NO_TERM };
  });
}
export async function setTaskStatus(taskId: string, status: z.infer<typeof taskStatus>): Promise<Result> {
  return mutate(z.object({ taskId: id, status: taskStatus }), { taskId, status }, async (db, v) =>
    db.from('studyflow_tasks').update({ status: v.status }).eq('id', v.taskId));
}

export async function addSubtask(taskId: string, title: string): Promise<Result> {
  return mutate(z.object({ taskId: id, title: subtaskTitle }), { taskId, title }, async (db, v) =>
    db.from('studyflow_subtasks').insert({ task_id: v.taskId, title: v.title }));
}
export async function setSubtaskDone(subtaskId: string, done: boolean): Promise<Result> {
  return mutate(z.object({ subtaskId: id, done: z.boolean() }), { subtaskId, done }, async (db, v) =>
    db.from('studyflow_subtasks').update({ done: v.done }).eq('id', v.subtaskId));
}

export async function saveEvent(rowId: string | null, input: EventInput): Promise<Result> {
  return mutate(z.object({ rowId: recordId, v: eventSchema }), { rowId, v: input }, async (db, { rowId, v }, userId) => {
    const tz = await timezone(db, userId);
    const { start, end, ...rest } = v;
    const row = { ...rest, starts_at: toUtc(start, tz), ends_at: toUtc(end, tz) };
    if (rowId) return save(db, 'studyflow_events', rowId, row);
    const term_id = await currentTermId(db);
    return term_id ? save(db, 'studyflow_events', null, row, { term_id }) : { error: NO_TERM };
  });
}

/** ย้ายวันจากการลากในปฏิทิน (เวลาท้องถิ่น) */
export async function moveItem(kind: 'task' | 'event', rowId: string, start: string, end: string): Promise<Result> {
  const schema = z.object({ kind: z.enum(['task', 'event']), rowId: id, start: localDateTime, end: localDateTime });
  return mutate(schema, { kind, rowId, start, end }, async (db, v, userId) => {
    const tz = await timezone(db, userId);
    return v.kind === 'task'
      ? db.from('studyflow_tasks').update({ due_at: toUtc(v.start, tz) }).eq('id', v.rowId)
      : db.from('studyflow_events').update({ starts_at: toUtc(v.start, tz), ends_at: toUtc(v.end, tz) }).eq('id', v.rowId);
  });
}

const TABLES = {
  term: 'studyflow_academic_terms', course: 'studyflow_courses', slot: 'studyflow_class_schedules',
  task: 'studyflow_tasks', subtask: 'studyflow_subtasks', event: 'studyflow_events',
} as const;
export async function removeItem(kind: keyof typeof TABLES, rowId: string): Promise<Result> {
  const schema = z.object({ kind: z.enum(['term', 'course', 'slot', 'task', 'subtask', 'event']), rowId: id });
  return mutate(schema, { kind, rowId }, async (db, v) => db.from(TABLES[v.kind]).delete().eq('id', v.rowId));
}

export async function markNotificationsRead(): Promise<Result> {
  return mutate(z.null(), null, async (db) =>
    db.from('studyflow_notifications').update({ read_at: new Date().toISOString() }).is('read_at', null));
}
