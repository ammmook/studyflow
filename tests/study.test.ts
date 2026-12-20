import { describe, expect, it } from 'vitest';
import { addDays, relativeDue, startOfWeek, toLocal, toUtc, weekday } from '@/lib/date';
import { sampleData } from '@/lib/sample';
import { calendarItems, clashes, displayStatus, nextFree, nextUp, notificationsFor, overlaps, taskStats } from '@/lib/study';
import { courseSchema, eventSchema } from '@/lib/validations';

const BKK = 'Asia/Bangkok';
const now = '2026-12-20T03:00:00.000Z'; // อาทิตย์ 10:00 เวลาไทย

describe('date', () => {
  it('แปลงเวลาไปกลับได้ รวมถึงข้ามวัน', () => {
    expect(toLocal('2026-12-20T17:30:00Z', BKK)).toBe('2026-12-21T00:30');
    expect(toUtc('2026-12-21T00:30', BKK)).toBe('2026-12-20T17:30:00.000Z');
  });
  it('รองรับเวลาออมแสง', () => {
    for (const l of ['2026-03-08T08:00', '2026-03-07T08:00', '2026-11-01T08:00', '2026-07-01T23:59'])
      expect(toLocal(toUtc(l, 'America/New_York'), 'America/New_York')).toBe(l);
  });
  it('สัปดาห์เริ่มวันจันทร์', () => {
    expect(weekday('2026-12-21')).toBe(0);
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('บอกกำหนดส่งตามวันของผู้ใช้', () => {
    expect(relativeDue('2026-12-20T16:59:00Z', now, BKK)).toBe('วันนี้ 23:59');
    expect(relativeDue('2026-12-20T17:00:00Z', now, BKK)).toBe('พรุ่งนี้ 00:00');
  });
});

describe('สถานะและลำดับงาน', () => {
  it('เลยกำหนดเฉพาะงานที่ยังไม่เสร็จ', () => {
    const due_at = '2026-12-20T02:59:00Z';
    expect(displayStatus({ status: 'doing', due_at }, now)).toBe('overdue');
    expect(displayStatus({ status: 'submitted', due_at }, now)).toBe('submitted');
  });
  it('เรียงเลยกำหนดก่อน แล้วใกล้ครบกำหนด และไม่รวมงานที่ส่งแล้ว', () => {
    const d = sampleData(new Date(now));
    expect(nextUp(d.tasks, now).map((t) => t.id)).toEqual(['t1', 't2', 't3', 't5', 't4']);
  });
});

describe('ตารางและปฏิทิน', () => {
  it('คาบที่ต่อกันพอดีไม่ถือว่าชน', () => {
    const a = { day: 0, starts_at: '09:00', ends_at: '12:00' };
    expect(overlaps(a, { day: 0, starts_at: '12:00:00', ends_at: '13:00:00' })).toBe(false);
    expect(overlaps(a, { day: 0, starts_at: '11:30', ends_at: '13:00' })).toBe(true);
    expect(overlaps(a, { day: 1, starts_at: '09:00', ends_at: '12:00' })).toBe(false);
  });
  it('ไม่แสดงคาบเรียนนอกภาคเรียน', () => {
    const d = sampleData(new Date(now));
    const after = addDays(d.term!.ends_on, 1);
    expect(calendarItems(d, now, after, addDays(after, 7)).filter((i) => i.type === 'class')).toEqual([]);
  });
  it('กิจกรรมหลายวันแสดงแม้เริ่มก่อนช่วงที่ดู', () => {
    const d = sampleData(new Date(now));
    expect(calendarItems(d, now, '2027-01-02', '2027-01-03').some((i) => i.title === 'ค่ายชมรม')).toBe(true);
  });
  it('เตือนเมื่อกิจกรรมทับคาบเรียน', () => {
    const d = sampleData(new Date(now));
    expect(clashes(d, now, '2026-12-21T11:00', '2026-12-21T13:00').map((i) => i.title)).toEqual(['วิศวกรรมซอฟต์แวร์']);
    expect(clashes(d, now, '2026-12-21T12:00', '2026-12-21T13:00')).toEqual([]);
  });
});

describe('การแจ้งเตือน', () => {
  const d = sampleData(new Date(now));
  const refs = (data: typeof d, at = now) => notificationsFor(data, at).map((n) => `${n.kind}:${n.ref}`);
  const profile = (change: Partial<typeof d.profile>) => ({ ...d, profile: { ...d.profile, ...change } });
  it('เตือนตามวันที่เลือก และไม่เตือนงานที่ส่งแล้ว', () => {
    expect(refs(d).sort()).toEqual(['due:t2', 'due:t3', 'overdue:t1']);
    expect(refs({ ...d, tasks: d.tasks.map((t) => ({ ...t, status: 'done' as const })) })).toEqual([]);
  });
  it('ปิดแต่ละประเภทได้', () => {
    expect(refs(profile({ remind_overdue: false, remind_days: [] }))).toEqual([]);
    expect(refs(profile({ remind_days: [7] }))).toContain('exam:e3');
    expect(refs(profile({ remind_days: [7], remind_exam: false }))).not.toContain('exam:e3');
  });
  it('เตือนตามชั่วโมงที่กำหนดเอง', () => {
    const p = profile({ remind_days: [], remind_hours: 2 });
    expect(refs(p, '2026-12-20T23:59:00Z')).not.toContain('due:t2');
    expect(refs(p, '2026-12-21T00:00:00Z')).toContain('due:t2');
  });
  it('เตือนเมื่อหลายงานครบกำหนดวันเดียวกัน', () => {
    const due_at = d.tasks.find((t) => t.id === 't2')!.due_at;
    expect(refs({ ...d, tasks: d.tasks.map((t) => (t.id === 't3' ? { ...t, due_at } : t)) })).toContain('busy:null');
  });
});

describe('สรุปบน Dashboard', () => {
  const item = (start: string, end: string) => ({ type: 'class', start: `2026-12-21T${start}`, end: `2026-12-21T${end}` }) as never;
  it('หาช่วงว่างถัดไป', () => {
    const day = [item('09:00', '12:00'), item('12:10', '14:00')];
    expect(nextFree(day, '2026-12-21T07:00')).toEqual({ from: '08:00', to: '09:00' });
    expect(nextFree(day, '2026-12-21T10:00')).toEqual({ from: '14:00', to: '20:00' });
    expect(nextFree(day, '2026-12-21T19:45')).toBeNull();
  });
  it('นับงานตรงเวลาและล่าช้า', () => {
    const d = sampleData(new Date(now));
    const tasks = d.tasks.map((t) => (t.id === 't6' ? { ...t, submitted_at: now } : t));
    const s = taskStats(tasks, '2026-12-20', BKK);
    expect([s.onTime, s.late, s.percent]).toEqual([1, 1, 29]);
    expect(s.weeks.reduce((n, w) => n + w.count, 0)).toBe(7);
  });
});

describe('ตรวจข้อมูลในฟอร์ม', () => {
  it('ไม่รับลิงก์ javascript:', () => {
    const c = { code: 'A', name: 'B', instructor: '', contact: '', goal: '', credits: 3, color: 1, note: '' };
    expect(courseSchema.safeParse({ ...c, link: 'javascript:alert(1)' }).success).toBe(false);
    expect(courseSchema.safeParse({ ...c, link: 'https://a.co' }).success).toBe(true);
  });
  it('เวลาสิ้นสุดต้องหลังเวลาเริ่ม', () => {
    const e = { title: 'x', category: 'meeting', start: '2026-12-20T10:00', end: '2026-12-20T10:00', place: '', note: '' };
    expect(eventSchema.safeParse(e).success).toBe(false);
  });
});
