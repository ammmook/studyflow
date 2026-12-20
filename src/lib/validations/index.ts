import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max, `ยาวได้ไม่เกิน ${max} ตัวอักษร`);
const required = (msg: string, max: number) => text(max).min(1, msg);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:\d{2})?$/, 'ระบุเวลา');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'ระบุวันที่');
const local = z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:\d{2})?$/, 'ระบุวันและเวลา');
/** ยอมรับเฉพาะ http(s) กันลิงก์ javascript: */
const link = text(500).refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'ลิงก์ต้องขึ้นต้นด้วย https://');

export const termSchema = z
  .object({
    year: z.number('ใส่ปี พ.ศ. เช่น 2569').int().min(2500, 'ใส่ปี พ.ศ. เช่น 2569').max(2700, 'ใส่ปี พ.ศ. เช่น 2569'),
    semester: z.enum(['1', '2', 'summer']),
    starts_on: date,
    ends_on: date,
  })
  .refine((v) => v.ends_on > v.starts_on, { path: ['ends_on'], message: 'วันสิ้นสุดต้องอยู่หลังวันเปิดภาคเรียน' });

export const courseSchema = z.object({
  code: required('ใส่รหัสวิชา', 20),
  name: required('ใส่ชื่อวิชา', 120),
  instructor: text(120),
  contact: text(160),
  goal: z.enum(['', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D']),
  credits: z.number('ใส่ตัวเลข 0–12').int('ใส่ตัวเลข 0–12').min(0, 'ใส่ตัวเลข 0–12').max(12, 'ใส่ตัวเลข 0–12'),
  color: z.number().int().min(1).max(12),
  link,
  note: text(1000),
});

export const slotSchema = z
  .object({
    course_id: z.string().min(1, 'เลือกรายวิชา'),
    day: z.number().int().min(0).max(6),
    starts_at: time,
    ends_at: time,
    mode: z.enum(['onsite', 'online', 'hybrid']),
    room: text(120),
    link,
  })
  .refine((v) => v.ends_at > v.starts_at, { path: ['ends_at'], message: 'เวลาเลิกต้องอยู่หลังเวลาเริ่ม' });

export const taskSchema = z.object({
  title: required('ใส่ชื่องาน', 160),
  course_id: z.string(),
  due: local,
  kind: z.enum(['individual', 'group', 'exercise', 'report', 'presentation', 'project']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  status: z.enum(['todo', 'doing', 'review', 'submitted', 'done']),
  details: text(2000),
  assigned_on: z.union([z.literal(''), date]),
  full_score: z.number('ใส่ตัวเลข 0–1000').min(0, 'ใส่ตัวเลข 0–1000').max(1000, 'ใส่ตัวเลข 0–1000').nullable(),
  submit_via: text(120),
  doc_link: link,
  members: text(500),
  link,
  pinned: z.boolean(),
});

export const eventSchema = z
  .object({
    title: required('ใส่ชื่อกิจกรรม', 160),
    category: z.enum(['meeting', 'exam', 'study', 'activity', 'personal']),
    start: local,
    end: local,
    place: text(160),
    note: text(1000),
  })
  .refine((v) => v.end > v.start, { path: ['end'], message: 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม' });

export const TIMEZONES = [
  'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Seoul', 'Australia/Sydney',
  'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles',
] as const;

export const id = z.uuid();
export const localDateTime = local;
export const subtaskTitle = required('ใส่ชื่องานย่อย', 160);
export const taskStatus = z.enum(['todo', 'doing', 'review', 'submitted', 'done']);
const avatar = z.string().max(2_800_000).regex(/^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]*)?$/);
export const profileSchema = z.object({ full_name: required('ใส่ชื่อ', 80), timezone: z.enum(TIMEZONES), avatar: avatar.optional() });
export const remindSchema = z.object({
  email_enabled: z.boolean(),
  remind_days: z.array(z.number().int().min(0).max(30)).max(10),
  remind_hours: z.number().int().min(1).max(72).nullable(),
  remind_overdue: z.boolean(),
  remind_exam: z.boolean(),
  remind_busy: z.boolean(),
  daily_summary: z.boolean(),
  weekly_summary: z.boolean(),
  summary_time: time,
  quiet_start: time.nullable(),
  quiet_end: time.nullable(),
});
export const readSchema = z.array(z.string().max(100)).max(500);

const email = z.email('ใส่อีเมลให้ครบ เช่น name@university.ac.th');
const newPassword = z.string().min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร').max(72, 'รหัสผ่านยาวเกินไป');
export const loginSchema = z.object({ email, password: z.string().min(1, 'ใส่รหัสผ่าน') });
export const signupSchema = z.object({ full_name: required('ใส่ชื่อ', 80), email, password: newPassword });
export const forgotSchema = z.object({ email });
export const passwordSchema = z.object({ password: newPassword });
export const resetSchema = passwordSchema.extend({ confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' });
export const contactSchema = z.object({ email, topic: z.enum(['problem', 'idea', 'other']), message: required('เล่ารายละเอียดให้เราทราบ', 2000) });

export type TermInput = z.infer<typeof termSchema>;
export type CourseInput = z.infer<typeof courseSchema>;
export type SlotInput = z.infer<typeof slotSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type RemindInput = z.infer<typeof remindSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
