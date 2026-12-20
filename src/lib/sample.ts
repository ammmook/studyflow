import type { AppData, ClassSlot, Course, StudyEvent, Subtask, Task } from '@/types';
import { addDays, startOfWeek, toLocal, toUtc } from './date';

/** ข้อมูลตัวอย่างสำหรับผู้เยี่ยมชม วันที่อิงจากวันนี้เสมอ หน้าจอจึงมีของให้ดูทุกวัน */
export function sampleData(nowDate = new Date()): AppData {
  const tz = 'Asia/Bangkok';
  const now = nowDate.toISOString();
  const today = toLocal(now, tz).slice(0, 10);
  const monday = startOfWeek(today);
  const at = (days: number, time: string) => toUtc(`${addDays(today, days)}T${time}`, tz);
  const term_id = 'sample-term';

  const course = (id: string, code: string, name: string, instructor: string, color: number): Course =>
    ({ id, term_id, code, name, instructor, contact: '', goal: '', credits: 3, color, link: '', note: '' });
  const slot = (course_id: string, day: number, starts_at: string, ends_at: string, room: string): ClassSlot =>
    ({ id: `${course_id}-${day}`, course_id, day, starts_at, ends_at, room, mode: room ? 'onsite' : 'online', link: '' });
  const subs = (done: number, titles: string[]): Subtask[] =>
    titles.map((title, i) => ({ id: `${title}-${i}`, title, done: i < done, created_at: now }));
  const task = (id: string, course_id: string, title: string, due_at: string, rest: Partial<Task>): Task => ({
    id, term_id, course_id, title, due_at, details: '', kind: 'individual', priority: 'medium', status: 'todo',
    submitted_at: null, assigned_on: '', full_score: null, submit_via: '', doc_link: '', members: '', link: '', pinned: false, subtasks: [], ...rest,
  });
  const event = (id: string, category: StudyEvent['category'], title: string, starts_at: string, ends_at: string, place: string): StudyEvent =>
    ({ id, term_id, category, title, starts_at, ends_at, place, note: '' });

  const term = {
    id: term_id, year: Number(today.slice(0, 4)) + 543, semester: '2' as const,
    starts_on: addDays(monday, -42), ends_on: addDays(monday, 76), is_current: true,
  };

  return {
    now,
    signedIn: false,
    profile: {
      id: 'sample', full_name: 'ณัฐ', email: 'nat@example.com', avatar: '', timezone: tz, email_enabled: true, remind_days: [3, 1], remind_hours: null, remind_overdue: true,
      remind_exam: true, remind_busy: true, daily_summary: true, weekly_summary: false, summary_time: '07:00',
      quiet_start: '22:00', quiet_end: '07:00', tutorial_done: true,
    },
    terms: [term],
    term,
    courses: [
      course('c1', 'CS341', 'วิศวกรรมซอฟต์แวร์', 'ผศ.ดร.วรรณา', 2),
      course('c2', 'CS362', 'การออกแบบปฏิสัมพันธ์', 'อ.ปริญญา', 1),
      course('c3', 'MA211', 'พีชคณิตเชิงเส้น', 'รศ.ดร.สมชาย', 3),
      course('c4', 'EN201', 'ภาษาอังกฤษเชิงวิชาการ', 'อ.ฮาร์เปอร์', 4),
      course('c5', 'BA103', 'การเงินดิจิทัล', 'อ.ธนพร', 5),
    ],
    slots: [
      slot('c1', 0, '09:00', '12:00', 'IT 3202'), slot('c5', 0, '14:00', '16:00', 'BA 503'),
      slot('c3', 1, '10:30', '12:00', 'LC 204'), slot('c2', 1, '13:00', '16:00', 'Lab 5'),
      slot('c4', 2, '09:00', '11:00', ''), slot('c1', 2, '13:00', '15:00', 'IT 3202'),
      slot('c3', 3, '10:30', '12:00', 'LC 204'), slot('c5', 3, '15:00', '17:00', 'BA 503'),
      slot('c2', 4, '09:00', '11:00', 'Lab 5'), slot('c4', 4, '13:00', '14:30', ''),
    ],
    tasks: [
      task('t7', 'c3', 'แบบฝึกหัดชุดที่ 4', at(-8, '09:00'), { status: 'done', kind: 'exercise', submitted_at: at(-9, '21:00') }),
      task('t6', 'c5', 'วิเคราะห์แอปการเงิน 1 แอป', at(-3, '18:00'), { status: 'submitted', submitted_at: at(-4, '20:10') }),
      task('t1', 'c1', 'รายงานบทที่ 3: Use case', at(-1, '23:59'), {
        status: 'doing', kind: 'report', priority: 'high', subtasks: subs(2, ['รวบรวมความต้องการ', 'วาดไดอะแกรม', 'เขียนคำอธิบาย']),
      }),
      task('t2', 'c3', 'แบบฝึกหัดชุดที่ 5', at(1, '09:00'), { kind: 'exercise', priority: 'urgent' }),
      task('t3', 'c2', 'สไลด์สรุปผลสัมภาษณ์ผู้ใช้', at(2, '13:00'), {
        status: 'doing', kind: 'presentation', priority: 'high', pinned: true,
        subtasks: subs(3, ['ถอดเทปสัมภาษณ์', 'จัดกลุ่มประเด็น', 'ร่างสไลด์', 'ซ้อมพูด']),
      }),
      task('t4', 'c4', 'เรียงความ 500 คำ', at(6, '23:59'), { kind: 'report' }),
      task('t5', 'c1', 'โครงงานกลุ่ม Sprint 2', at(10, '23:59'), {
        kind: 'project', priority: 'high', subtasks: subs(0, ['แบ่งงาน', 'ทำหน้าเข้าสู่ระบบ', 'เขียนเทสต์']),
      }),
    ],
    events: [
      event('e1', 'meeting', 'ประชุมกลุ่มโครงงาน', at(0, '17:30'), at(0, '18:30'), 'ห้องสมุด ชั้น 3'),
      event('e2', 'study', 'อ่านพีชคณิต บทที่ 4–5', at(3, '19:00'), at(3, '21:00'), ''),
      event('e3', 'exam', 'สอบกลางภาค MA211', at(5, '09:00'), at(5, '12:00'), 'LC 204'),
      event('e4', 'activity', 'ค่ายชมรม', at(12, '08:00'), at(14, '16:00'), 'นครนายก'),
    ],
    read: [],
  };
}
