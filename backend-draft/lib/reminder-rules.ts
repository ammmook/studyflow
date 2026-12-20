import { daysBetween, toLocal, toMinutes } from '@/lib/date';

/** การเตือนที่ถึงเวลาส่ง: จำนวนวันก่อนกำหนด, -1 เมื่อเลยกำหนด, null เมื่อยังไม่ถึงเวลา */
export function reminderBucket(
  dueAt: string, now: string, p: { timezone: string; remind_days: number[]; remind_overdue: boolean },
): number | null {
  if (Date.parse(dueAt) < Date.parse(now)) return p.remind_overdue ? -1 : null;
  const left = daysBetween(toLocal(now, p.timezone), toLocal(dueAt, p.timezone));
  const reached = p.remind_days.filter((d) => left <= d);
  return reached.length ? Math.min(...reached) : null;
}

export function inQuietHours(now: string, p: { timezone: string; quiet_start: string | null; quiet_end: string | null }) {
  if (!p.quiet_start || !p.quiet_end) return false;
  const t = toMinutes(toLocal(now, p.timezone).slice(11));
  const a = toMinutes(p.quiet_start), b = toMinutes(p.quiet_end);
  return a <= b ? t >= a && t < b : t >= a || t < b;
}
