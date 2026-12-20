import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

/** รัน migration จริงบน Postgres ในหน่วยความจำ โดยจำลองส่วนที่ Supabase เตรียมไว้ให้ */
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
let db: PGlite;

async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.uid', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
const addTerm = async (user: string, year = 2569) =>
  (await as<{ id: string }>(user, `insert into studyflow_academic_terms (year, semester, starts_on, ends_on)
    values ($1, '2', '2026-11-01', '2027-03-01') returning id`, [year]))[0].id;

let termA: string, courseA: string, taskA: string;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
  `);
  for (const f of ['0001_init', '0002_course_colors', '0003_tutorial_done']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  await db.query(`insert into auth.users values ($1, '{"full_name":"เอ"}'), ($2, null)`, [A, B]);
  termA = await addTerm(A);
  courseA = (await as<{ id: string }>(A, `insert into studyflow_courses (term_id, code, name) values ($1, 'CS1', 'วิชา') returning id`, [termA]))[0].id;
  taskA = (await as<{ id: string }>(A, `insert into studyflow_tasks (term_id, course_id, title, due_at) values ($1, $2, 'งาน', now()) returning id`, [termA, courseA]))[0].id;
});

describe('ฐานข้อมูล', () => {
  it('สร้างโปรไฟล์ให้ผู้ใช้ใหม่อัตโนมัติ', async () => {
    expect(await as(A, 'select full_name from studyflow_profiles')).toEqual([{ full_name: 'เอ' }]);
  });
  it('จำว่าดูแนะนำแล้ว: เริ่มเป็นเท็จ ตั้งได้เฉพาะของตัวเอง', async () => {
    expect(await as(B, 'select tutorial_done from studyflow_profiles')).toEqual([{ tutorial_done: false }]);
    expect(await as(B, `update studyflow_profiles set tutorial_done = true where id = $1 returning id`, [A])).toEqual([]);
    expect(await as(B, 'select tutorial_done from studyflow_profiles')).toEqual([{ tutorial_done: false }]);
    expect(await as(B, 'update studyflow_profiles set tutorial_done = true returning tutorial_done')).toEqual([{ tutorial_done: true }]);
    await db.query('update studyflow_profiles set tutorial_done = false');
  });
  it('รัน migration ซ้ำได้ และผู้ที่มีภาคเรียนอยู่แล้วถือว่าดูแนะนำแล้ว', async () => {
    await db.exec(readFileSync('supabase/migrations/0003_tutorial_done.sql', 'utf8'));
    const { rows } = await db.query<{ id: string; tutorial_done: boolean }>('select id, tutorial_done from studyflow_profiles');
    expect(Object.fromEntries(rows.map((r) => [r.id, r.tutorial_done]))).toEqual({ [A]: true, [B]: false });
  });
  it('ทุกตารางของโปรเจกต์ขึ้นต้นด้วย studyflow_ และเปิด RLS', async () => {
    const { rows } = await db.query<{ tablename: string; rowsecurity: boolean }>(`select tablename, rowsecurity from pg_tables where schemaname = 'public'`);
    expect(rows).toHaveLength(9);
    expect(rows.every((r) => r.tablename.startsWith('studyflow_') && r.rowsecurity)).toBe(true);
  });
  it('ผู้ใช้อื่นอ่าน แก้ และลบข้อมูลไม่ได้', async () => {
    for (const t of ['academic_terms', 'courses', 'tasks']) expect(await as(B, `select * from studyflow_${t}`)).toEqual([]);
    expect(await as(B, `update studyflow_tasks set title = 'x' where id = $1 returning id`, [taskA])).toEqual([]);
    expect(await as(B, `delete from studyflow_tasks where id = $1 returning id`, [taskA])).toEqual([]);
  });
  it('อ้างถึงแถวของผู้อื่นหรือสวมเป็นเจ้าของไม่ได้', async () => {
    const termB = await addTerm(B);
    await expect(as(B, `insert into studyflow_tasks (term_id, course_id, title, due_at) values ($1, $2, 'x', now())`, [termB, courseA])).rejects.toThrow(/foreign key/);
    await expect(as(B, `insert into studyflow_subtasks (task_id, title) values ($1, 'x')`, [taskA])).rejects.toThrow(/foreign key/);
    await expect(as(B, `insert into studyflow_subtasks (task_id, title, user_id) values ($1, 'x', $2)`, [taskA, A])).rejects.toThrow(/row-level security/);
  });
  it('ผู้ที่ไม่เข้าสู่ระบบเข้าถึงไม่ได้ และผู้ใช้สร้างแจ้งเตือนเองไม่ได้', async () => {
    await expect(as(null, 'select * from studyflow_tasks')).rejects.toThrow(/permission denied/);
    await expect(as(A, `insert into studyflow_notifications (user_id, kind, title) values ($1, 'due', 'x')`, [A])).rejects.toThrow(/permission denied/);
  });
  it('มีภาคเรียนปัจจุบันได้ครั้งละหนึ่ง และตั้งของผู้อื่นไม่ได้', async () => {
    const second = await addTerm(A, 2570);
    await as(A, 'select studyflow_set_current_term($1)', [termA]);
    await as(A, 'select studyflow_set_current_term($1)', [second]);
    expect(await as(A, 'select id from studyflow_academic_terms where is_current')).toEqual([{ id: second }]);
    await expect(as(B, 'select studyflow_set_current_term($1)', [termA])).rejects.toThrow(/term not found/);
  });
  it('บันทึกเวลาส่งเมื่อส่งงาน และล้างเมื่อย้อนสถานะ', async () => {
    const set = (s: string) => as<{ submitted_at: Date | null }>(A, `update studyflow_tasks set status = $1 where id = $2 returning submitted_at`, [s, taskA]);
    expect((await set('submitted'))[0].submitted_at).not.toBeNull();
    expect((await set('todo'))[0].submitted_at).toBeNull();
  });
  it('ลบรายวิชาแล้วงานยังอยู่', async () => {
    await as(A, 'delete from studyflow_courses where id = $1', [courseA]);
    expect(await as(A, 'select course_id from studyflow_tasks where id = $1', [taskA])).toEqual([{ course_id: null }]);
  });
  it('ลบบัญชีแล้วข้อมูลหายทั้งหมด', async () => {
    await db.query('delete from auth.users where id = $1', [A]);
    const { rows } = await db.query('select 1 from studyflow_tasks where user_id = $1', [A]);
    expect(rows).toEqual([]);
  });
});
