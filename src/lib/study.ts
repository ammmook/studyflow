import type { AppData, ClassSlot, Course, DisplayStatus, EventCategory, Notification, Priority, Task, TaskKind, TaskStatus, Term } from '@/types';
import { addDays, daysBetween, relativeDue, shortDate, startOfWeek, toLocal, toMinutes, toUtc, weekday } from './date';

export const STATUS_LABEL: Record<DisplayStatus, string> = {
  todo: 'ยังไม่เริ่ม', doing: 'กำลังทำ', review: 'รอตรวจสอบ', submitted: 'ส่งแล้ว', done: 'เสร็จสิ้น',
  overdue: 'เลยกำหนด', soon: 'ใกล้ครบกำหนด',
};
export const PRIORITY_LABEL: Record<Priority, string> = { low: 'ต่ำ', medium: 'ปานกลาง', high: 'สูง', urgent: 'เร่งด่วน' };
export const KIND_LABEL: Record<TaskKind, string> = {
  individual: 'งานเดี่ยว', group: 'งานกลุ่ม', exercise: 'แบบฝึกหัด', report: 'รายงาน', presentation: 'การนำเสนอ', project: 'โครงงาน',
};
export const CATEGORY_LABEL: Record<EventCategory, string> = {
  meeting: 'นัดหมาย', exam: 'สอบ', study: 'อ่านหนังสือ', activity: 'กิจกรรม', personal: 'ธุระส่วนตัว',
};
export const SEMESTER_LABEL: Record<Term['semester'], string> = { '1': 'ภาคเรียนที่ 1', '2': 'ภาคเรียนที่ 2', summer: 'ภาคฤดูร้อน' };

const SOON_MS = 3 * 86_400_000;
export const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export const termLabel = (t: Term) => `${SEMESTER_LABEL[t.semester]} ปี ${t.year}`;
export const courseColor = (c?: Course | null) => (c ? `var(--course-${c.color})` : 'var(--ink-subtle)');
export const isFinished = (t: { status: TaskStatus }) => t.status === 'submitted' || t.status === 'done';

export function displayStatus(task: Pick<Task, 'status' | 'due_at'>, now: string): DisplayStatus {
  if (isFinished(task)) return task.status;
  const left = Date.parse(task.due_at) - Date.parse(now);
  if (left < 0) return 'overdue';
  return left <= SOON_MS ? 'soon' : task.status;
}

/** ลำดับ "ควรทำต่อ": เลยกำหนด → ใกล้ครบกำหนด → สำคัญสูง → ยังไม่เริ่ม แล้วจึงดูกำหนดส่ง */
export function nextUp(tasks: Task[], now: string): Task[] {
  const key = (t: Task) => {
    const s = displayStatus(t, now);
    return [s === 'overdue' ? 0 : s === 'soon' ? 1 : 2, PRIORITY_RANK[t.priority], t.status === 'todo' ? 0 : 1, Date.parse(t.due_at)];
  };
  return tasks
    .filter((t) => !isFinished(t))
    .map((t) => ({ t, k: key(t) }))
    .sort((a, b) => {
      const i = a.k.findIndex((v, n) => v !== b.k[n]);
      return i < 0 ? 0 : a.k[i] - b.k[i];
    })
    .map((x) => x.t);
}

type Span = Pick<ClassSlot, 'day' | 'starts_at' | 'ends_at'>;
export const overlaps = (a: Span, b: Span) =>
  a.day === b.day && toMinutes(a.starts_at) < toMinutes(b.ends_at) && toMinutes(b.starts_at) < toMinutes(a.ends_at);

/** คาบเรียนของวันที่กำหนด ว่างเมื่ออยู่นอกภาคเรียน */
export function classesOn(date: string, data: Pick<AppData, 'slots' | 'term'>): ClassSlot[] {
  if (!data.term || date < data.term.starts_on || date > data.term.ends_on) return [];
  return data.slots.filter((s) => s.day === weekday(date)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

export type CalendarItem = {
  id: string;
  type: 'class' | 'task' | EventCategory;
  title: string;
  /** เวลาท้องถิ่น YYYY-MM-DDTHH:mm */
  start: string;
  end: string;
  place: string;
  color: string;
  overdue: boolean;
  courseId: string | null;
  /** เฉพาะงาน */
  status?: DisplayStatus;
  priority?: Priority;
  /** id ของแถวในฐานข้อมูล */
  ref: string;
};

/** รวมคาบเรียน งาน และกิจกรรมในช่วงวันที่ [from, to) */
export function calendarItems(data: AppData, now: string, from: string, to: string): CalendarItem[] {
  const tz = data.profile.timezone;
  const course = new Map(data.courses.map((c) => [c.id, c]));
  const items: CalendarItem[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) {
    for (const s of classesOn(d, data)) {
      const c = course.get(s.course_id);
      items.push({
        id: `class:${s.id}:${d}`, ref: s.id, type: 'class', title: c?.name ?? 'คาบเรียน',
        start: `${d}T${s.starts_at.slice(0, 5)}`, end: `${d}T${s.ends_at.slice(0, 5)}`,
        place: s.mode === 'online' ? 'ออนไลน์' : s.room, color: courseColor(c), overdue: false, courseId: s.course_id,
      });
    }
  }
  for (const t of data.tasks) {
    const at = toLocal(t.due_at, tz);
    items.push({
      id: `task:${t.id}`, ref: t.id, type: 'task', title: t.title, start: at, end: at, place: '',
      color: courseColor(t.course_id ? course.get(t.course_id) : null),
      overdue: displayStatus(t, now) === 'overdue', courseId: t.course_id, status: displayStatus(t, now), priority: t.priority,
    });
  }
  for (const e of data.events) {
    items.push({
      id: `event:${e.id}`, ref: e.id, type: e.category, title: e.title,
      start: toLocal(e.starts_at, tz), end: toLocal(e.ends_at, tz), place: e.place,
      color: 'var(--brand)', overdue: false, courseId: null,
    });
  }
  return items
    .filter((i) => i.start.slice(0, 10) < to && i.end.slice(0, 10) >= from)
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** คาบเรียนหรือกิจกรรมที่ทับกับช่วงเวลา (เวลาท้องถิ่น) ใช้เตือนก่อนบันทึก */
export function clashes(data: AppData, now: string, start: string, end: string, ignoreId?: string) {
  if (!start || !end || end <= start) return [];
  return calendarItems(data, now, start.slice(0, 10), addDays(end, 1)).filter(
    (i) => i.type !== 'task' && i.id !== ignoreId && i.start < end.slice(0, 16) && start.slice(0, 16) < i.end,
  );
}

export function termProgress(term: Term, today: string) {
  const ratio = daysBetween(term.starts_on, today) / daysBetween(term.starts_on, term.ends_on);
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100);
}

export function termStatus(term: Term, today: string) {
  return today < term.starts_on ? 'ยังไม่เริ่ม' : today > term.ends_on ? 'จบแล้ว' : 'กำลังเรียน';
}

/** ช่วงว่างถัดไปของวันนี้ (อย่างน้อย 30 นาที ระหว่าง 08:00–20:00) รับรายการของวันเดียวที่เรียงตามเวลา */
export function nextFree(items: CalendarItem[], nowLocal: string): { from: string; to: string } | null {
  const today = nowLocal.slice(0, 10);
  const END = '20:00';
  let from = nowLocal.slice(11) < '08:00' ? '08:00' : nowLocal.slice(11);
  for (const i of items) {
    if (i.type === 'task') continue;
    const start = i.start.slice(0, 10) < today ? '00:00' : i.start.slice(11);
    const end = i.end.slice(0, 10) > today ? '24:00' : i.end.slice(11);
    if (start > END) break;
    if (toMinutes(start) - toMinutes(from) >= 30) return { from, to: start };
    if (end > from) from = end;
  }
  return toMinutes(END) - toMinutes(from) >= 30 ? { from, to: END } : null;
}

export function taskStats(tasks: Task[], today: string, tz: string) {
  const finished = tasks.filter(isFinished);
  const late = finished.filter((t) => t.submitted_at && t.submitted_at > t.due_at).length;
  const dueDay = (t: Task) => toLocal(t.due_at, tz).slice(0, 10);
  const first = addDays(startOfWeek(today), -14);
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const start = addDays(first, i * 7);
    return { start, current: i === 2, count: tasks.filter((t) => startOfWeek(dueDay(t)) === start).length };
  });
  const perDay = new Map<string, number>();
  for (const t of tasks) if (!isFinished(t) && dueDay(t) >= today) perDay.set(dueDay(t), (perDay.get(dueDay(t)) ?? 0) + 1);
  const busiest = [...perDay].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return {
    percent: tasks.length ? Math.round((finished.length / tasks.length) * 100) : 0,
    onTime: finished.length - late, late, weeks,
    busiest: busiest ? { date: busiest[0], count: busiest[1] } : null,
  };
}

/** การแจ้งเตือนที่ถึงเวลาแล้ว คำนวณจากงาน การสอบ และการตั้งค่า ใหม่สุดอยู่บน */
export function notificationsFor(data: AppData, now: string): Notification[] {
  const p = data.profile;
  const tz = p.timezone;
  const nowMs = Date.parse(now);
  const at = (date: string) => toUtc(`${date}T${p.summary_time}`, tz);
  /** เวลาเตือนล่าสุดที่ผ่านมาแล้วของกำหนดนี้ */
  const fired = (due: string) => {
    const day = toLocal(due, tz).slice(0, 10);
    const times = p.remind_days.map((n) => at(addDays(day, -n)));
    if (p.remind_hours) times.push(new Date(Date.parse(due) - p.remind_hours * 3_600_000).toISOString());
    return times.filter((t) => Date.parse(t) <= nowMs && Date.parse(t) < Date.parse(due)).sort().at(-1);
  };
  const out: Notification[] = [];
  const open = data.tasks.filter((t) => !isFinished(t));
  for (const t of open) {
    const body = [data.courses.find((c) => c.id === t.course_id)?.name, `กำหนดส่ง ${relativeDue(t.due_at, now, tz)}`].filter(Boolean).join(' ');
    if (Date.parse(t.due_at) < nowMs) {
      if (p.remind_overdue) out.push({ id: `overdue:${t.id}:${t.due_at}`, kind: 'overdue', ref: t.id, title: `${t.title} เลยกำหนดแล้ว`, body, created_at: t.due_at });
      continue;
    }
    const when = fired(t.due_at);
    if (when) out.push({ id: `due:${t.id}:${when}`, kind: 'due', ref: t.id, title: `${t.title} ใกล้ครบกำหนด`, body, created_at: when });
  }
  if (p.remind_exam) {
    for (const e of data.events) {
      const when = e.category === 'exam' && Date.parse(e.starts_at) > nowMs && fired(e.starts_at);
      if (when) out.push({ id: `exam:${e.id}:${when}`, kind: 'exam', ref: e.id, title: `${e.title} ใกล้ถึงแล้ว`, body: [relativeDue(e.starts_at, now, tz), e.place].filter(Boolean).join(' '), created_at: when });
    }
  }
  if (p.remind_busy) {
    const today = toLocal(now, tz).slice(0, 10);
    for (let n = 0; n <= 7; n++) {
      const day = addDays(today, n);
      const count = open.filter((t) => Date.parse(t.due_at) >= nowMs && toLocal(t.due_at, tz).slice(0, 10) === day).length;
      const when = at(addDays(day, -7));
      if (count > 1 && Date.parse(when) <= nowMs)
        out.push({ id: `busy:${day}:${count}`, kind: 'busy', ref: null, title: `${shortDate(day)} มีงานครบกำหนด ${count} งาน`, body: 'ครบกำหนดวันเดียวกัน ควรเริ่มทำล่วงหน้า', created_at: when });
    }
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
