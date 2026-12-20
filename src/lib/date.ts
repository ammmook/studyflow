/** เวลาในฐานข้อมูลเป็น UTC เสมอ ส่วนหน้าจอใช้ "เวลาท้องถิ่น" รูปแบบ YYYY-MM-DDTHH:mm ตามเขตเวลาของผู้ใช้ */

export const DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
export const DAYS_SHORT = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'];
export const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
export const MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

const DAY_MS = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    });
    formatters.set(tz, f);
  }
  return f;
}

/** UTC → YYYY-MM-DDTHH:mm ในเขตเวลา tz */
export function toLocal(instant: string | Date, tz: string): string {
  const p = Object.fromEntries(formatter(tz).formatToParts(new Date(instant)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** YYYY-MM-DDTHH:mm ในเขตเวลา tz → UTC ISO */
export function toUtc(local: string, tz: string): string {
  const wall = Date.parse(`${local.slice(0, 16)}:00Z`);
  const offsetAt = (ms: number) => Date.parse(`${toLocal(new Date(ms), tz)}:00Z`) - ms;
  // คำนวณซ้ำหนึ่งรอบเพื่อให้ถูกในวันที่เปลี่ยนเวลาออมแสง
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess)).toISOString();
}

const dayNumber = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00Z`) / DAY_MS;

export const addDays = (date: string, n: number) =>
  new Date((dayNumber(date) + n) * DAY_MS).toISOString().slice(0, 10);
/** จำนวนวันตามปฏิทินจาก a ถึง b */
export const daysBetween = (a: string, b: string) => dayNumber(b) - dayNumber(a);
/** 0 = จันทร์ */
export const weekday = (date: string) => (new Date(dayNumber(date) * DAY_MS).getUTCDay() + 6) % 7;
export const startOfWeek = (date: string) => addDays(date, -weekday(date));
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** "24 ธ.ค." */
export const shortDate = (date: string) =>
  `${Number(date.slice(8, 10))} ${MONTHS_SHORT[Number(date.slice(5, 7)) - 1]}`;
/** "24 ธันวาคม 2569" */
export const longDate = (date: string) =>
  `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(0, 4)) + 543}`;

/** "วันนี้ 23:59", "พรุ่งนี้ 09:00", "24 ธ.ค. 13:00" */
export function relativeDue(instant: string, now: string, tz: string): string {
  const local = toLocal(instant, tz);
  const diff = daysBetween(toLocal(now, tz), local);
  const day = diff === 0 ? 'วันนี้' : diff === 1 ? 'พรุ่งนี้' : diff === -1 ? 'เมื่อวาน' : shortDate(local);
  return `${day} ${local.slice(11)}`;
}
