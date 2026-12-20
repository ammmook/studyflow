'use server';

import { z } from 'zod';
import { toUtc } from '@/lib/date';
import {
  courseSchema, eventSchema, id, slotSchema, subtaskTitle, taskSchema, taskStatus, termSchema,
  type CourseInput, type EventInput, type SlotInput, type TaskInput, type TermInput,
} from '@/lib/validations';
import { mutate, type Result } from './session';

type Db = Parameters<Parameters<typeof mutate>[2]>[0];

async function timezone(db: Db, userId: string): Promise<string> {
  const { data } = await db.from('studyflow_profiles').select('timezone').eq('id', userId).single();
  return data?.timezone ?? 'Asia/Bangkok';
}

/**
 * บันทึกแถวเดียว: termId มีค่า = เพิ่มใหม่ในภาคเรียนนั้น (id ออกโดยเบราว์เซอร์ ผ่านการตรวจเป็น uuid)
 * termId เป็น null = แก้ไขแถวเดิม ฐานข้อมูลตรวจเจ้าของให้ด้วย foreign key (id, user_id) และ RLS
 */
const save = (db: Db, table: string, rowId: string, row: object, extra?: object) =>
  extra ? db.from(table).insert({ ...row, ...extra, id: rowId }) : db.from(table).update(row).eq('id', rowId);

const withTerm = z.object({ rowId: id, termId: id.nullable() });

export async function saveTerm(rowId: string, input: TermInput, create: boolean): Promise<Result> {
  return mutate(z.object({ rowId: id, v: termSchema }), { rowId, v: input }, async (db, { rowId, v }) => {
    const table = 'studyflow_academic_terms';
    const { error } = create
      ? await db.from(table).insert({ ...v, id: rowId })
      : await db.from(table).update(v).eq('id', rowId);
    if (error?.code === '23505') return { error: 'มีภาคเรียนนี้อยู่แล้ว เลือกปีหรือภาคเรียนอื่น' };
    if (error || !create) return { error };
    return db.rpc('studyflow_set_current_term', { p_term_id: rowId });
  });
}
export async function setCurrentTerm(termId: string): Promise<Result> {
  return mutate(id, termId, async (db, v) => db.rpc('studyflow_set_current_term', { p_term_id: v }));
}

export async function saveCourse(rowId: string, input: CourseInput, termId: string | null): Promise<Result> {
  return mutate(withTerm.extend({ v: courseSchema }), { rowId, termId, v: input }, async (db, { rowId, termId, v }) =>
    save(db, 'studyflow_courses', rowId, v, termId ? { term_id: termId } : undefined));
}

export async function saveSlot(rowId: string, input: SlotInput, create: boolean): Promise<Result> {
  return mutate(z.object({ rowId: id, v: slotSchema }), { rowId, v: input }, async (db, { rowId, v }) =>
    save(db, 'studyflow_class_schedules', rowId, v, create ? {} : undefined));
}

export async function saveTask(rowId: string, input: TaskInput, termId: string | null): Promise<Result> {
  return mutate(withTerm.extend({ v: taskSchema }), { rowId, termId, v: input }, async (db, { rowId, termId, v }, userId) => {
    const { due, course_id, assigned_on, ...rest } = v;
    const row = { ...rest, course_id: course_id || null, assigned_on: assigned_on || null, due_at: toUtc(due, await timezone(db, userId)) };
    return save(db, 'studyflow_tasks', rowId, row, termId ? { term_id: termId } : undefined);
  });
}
export async function setTaskStatus(taskId: string, status: z.infer<typeof taskStatus>): Promise<Result> {
  return mutate(z.object({ taskId: id, status: taskStatus }), { taskId, status }, async (db, v) =>
    db.from('studyflow_tasks').update({ status: v.status }).eq('id', v.taskId));
}

export async function addSubtask(taskId: string, subtaskId: string, title: string, done: boolean): Promise<Result> {
  return mutate(z.object({ taskId: id, subtaskId: id, title: subtaskTitle, done: z.boolean() }), { taskId, subtaskId, title, done },
    async (db, v) => db.from('studyflow_subtasks').insert({ id: v.subtaskId, task_id: v.taskId, title: v.title, done: v.done }));
}
export async function setSubtaskDone(subtaskId: string, done: boolean): Promise<Result> {
  return mutate(z.object({ subtaskId: id, done: z.boolean() }), { subtaskId, done }, async (db, v) =>
    db.from('studyflow_subtasks').update({ done: v.done }).eq('id', v.subtaskId));
}

export async function saveEvent(rowId: string, input: EventInput, termId: string | null): Promise<Result> {
  return mutate(withTerm.extend({ v: eventSchema }), { rowId, termId, v: input }, async (db, { rowId, termId, v }, userId) => {
    const tz = await timezone(db, userId);
    const { start, end, ...rest } = v;
    const row = { ...rest, starts_at: toUtc(start, tz), ends_at: toUtc(end, tz) };
    return save(db, 'studyflow_events', rowId, row, termId ? { term_id: termId } : undefined);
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
