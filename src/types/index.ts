export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'doing' | 'review' | 'submitted' | 'done';
/** สถานะที่แสดงจริง: เพิ่ม "เลยกำหนด" และ "ใกล้ครบกำหนด" ซึ่งคำนวณจากเวลา */
export type DisplayStatus = TaskStatus | 'overdue' | 'soon';
export type TaskKind = 'individual' | 'group' | 'exercise' | 'report' | 'presentation' | 'project';
export type ClassMode = 'onsite' | 'online' | 'hybrid';
export type EventCategory = 'meeting' | 'exam' | 'study' | 'activity' | 'personal';

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  /** data URL ของรูป ว่าง = ใช้ตัวอักษรแรกของชื่อ */
  avatar: string;
  timezone: string;
  email_enabled: boolean;
  remind_days: number[];
  /** เตือนก่อนกำหนดกี่ชั่วโมง null = ไม่ใช้ */
  remind_hours: number | null;
  remind_overdue: boolean;
  remind_exam: boolean;
  remind_busy: boolean;
  daily_summary: boolean;
  weekly_summary: boolean;
  /** เวลาส่งการเตือนรายวันและสรุป HH:mm */
  summary_time: string;
  quiet_start: string | null;
  quiet_end: string | null;
  /** เคยดูแนะนำการใช้งานแล้ว */
  tutorial_done: boolean;
};
export type Term = {
  id: string;
  year: number;
  semester: '1' | '2' | 'summer';
  starts_on: string;
  ends_on: string;
  is_current: boolean;
};
export type Course = {
  id: string;
  term_id: string;
  code: string;
  name: string;
  instructor: string;
  contact: string;
  goal: '' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D+' | 'D';
  credits: number;
  color: number;
  link: string;
  note: string;
};
export type ClassSlot = {
  id: string;
  course_id: string;
  /** 0 = จันทร์ */
  day: number;
  starts_at: string;
  ends_at: string;
  mode: ClassMode;
  room: string;
  link: string;
};
export type Subtask = { id: string; title: string; done: boolean; created_at: string };
export type Task = {
  id: string;
  term_id: string;
  course_id: string | null;
  title: string;
  details: string;
  kind: TaskKind;
  priority: Priority;
  status: TaskStatus;
  due_at: string;
  submitted_at: string | null;
  /** YYYY-MM-DD หรือว่าง */
  assigned_on: string;
  full_score: number | null;
  submit_via: string;
  doc_link: string;
  members: string;
  link: string;
  pinned: boolean;
  subtasks: Subtask[];
};
export type StudyEvent = {
  id: string;
  term_id: string;
  title: string;
  category: EventCategory;
  starts_at: string;
  ends_at: string;
  place: string;
  note: string;
};
export type Notification = {
  id: string;
  kind: 'due' | 'overdue' | 'exam' | 'busy';
  /** id ของงานหรือกิจกรรม ว่างเมื่อเป็นการเตือนรวม */
  ref: string | null;
  title: string;
  body: string;
  created_at: string;
};
export type AppData = {
  now: string;
  /** false = ผู้เยี่ยมชม เห็นข้อมูลตัวอย่างและแก้ไขไม่ได้ */
  signedIn: boolean;
  profile: Profile;
  terms: Term[];
  term: Term | null;
  courses: Course[];
  slots: ClassSlot[];
  tasks: Task[];
  events: StudyEvent[];
  /** id ของการแจ้งเตือนที่อ่านแล้ว ตัวข้อความคำนวณจากงานและการตั้งค่า */
  read: string[];
};
