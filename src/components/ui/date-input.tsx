'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

/**
 * ช่องกรอกวันที่แบบ วว/ดด/ปปปป และเวลาแบบ 24 ชั่วโมงเสมอ ไม่ขึ้นกับภาษาของเบราว์เซอร์
 * (ช่อง type="date" ของเบราว์เซอร์แสดงเป็น mm/dd/yyyy ในเครื่องที่ตั้งเป็นอังกฤษ และเปลี่ยนรูปแบบไม่ได้)
 * ค่าที่ส่งออกยังเป็น YYYY-MM-DD / HH:mm / YYYY-MM-DDTHH:mm เหมือนเดิม ส่วนที่กรอกไม่ครบหรือไม่ถูกต้องส่งออกเป็น ''
 */
type Base = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'>;

const digits = (s: string, max: number) => s.replace(/\D/g, '').slice(0, max);

const maskDate = (raw: string) => {
  const d = digits(raw, 8);
  return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const maskTime = (raw: string) => {
  const d = digits(raw, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

const isoToText = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};
function textToIso(text: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return '';
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d)); // กันวันที่ที่ไม่มีจริง เช่น 31/02
  return y >= 1900 && probe.getUTCFullYear() === y && probe.getUTCMonth() === mo - 1 && probe.getUTCDate() === d ? `${m[3]}-${m[2]}-${m[1]}` : '';
}
const validTime = (t: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : '');

export function DateInput({ value, onChange, className, ...p }: Base & { value: string; onChange: (iso: string) => void }) {
  const [text, setText] = useState(isoToText(value));
  const [seen, setSeen] = useState(value);
  const picker = useRef<HTMLInputElement>(null);
  // ค่าถูกเปลี่ยนจากภายนอก (เช่น รีเซ็ตฟอร์ม) จึงปรับข้อความตาม แต่ไม่ทับข้อความที่ผู้ใช้กำลังพิมพ์ค้างอยู่
  if (value !== seen) {
    setSeen(value);
    if (value !== textToIso(text)) setText(isoToText(value));
  }
  const change = (t: string) => { setText(t); setSeen(textToIso(t)); onChange(textToIso(t)); };

  return (
    <div className="relative">
      <input {...p} type="text" inputMode="numeric" autoComplete="off" placeholder="วว/ดด/ปปปป" maxLength={10}
        value={text} onChange={(e) => change(maskDate(e.target.value))} className={cn('sf-input pr-11', className)} />
      <button type="button" tabIndex={-1} aria-label="เลือกจากปฏิทิน" onClick={() => picker.current?.showPicker()}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-muted hover:text-brand">
        <Icon name="calendar" size={18} />
      </button>
      <input ref={picker} type="date" tabIndex={-1} aria-hidden value={textToIso(text)} onChange={(e) => e.target.value && change(isoToText(e.target.value))}
        className="pointer-events-none absolute right-0 bottom-0 size-px opacity-0" />
    </div>
  );
}

export function TimeInput({ value, onChange, className, ...p }: Base & { value: string; onChange: (hm: string) => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== validTime(text)) setText(value);
  }
  const change = (t: string) => { setText(t); setSeen(validTime(t)); onChange(validTime(t)); };

  return (
    <input {...p} type="text" inputMode="numeric" autoComplete="off" placeholder="ชช:นน" maxLength={5} aria-label={p['aria-label'] ?? 'เวลา (24 ชั่วโมง)'}
      value={text} onChange={(e) => change(maskTime(e.target.value))} className={cn('sf-input w-24 text-center', className)} />
  );
}

/** วันที่คู่กับเวลา ค่าเป็น YYYY-MM-DDTHH:mm */
export function DateTimeInput({ value, onChange, id, ...p }: Base & { value: string; onChange: (local: string) => void }) {
  const split = (v: string) => ({ date: v.slice(0, 10), time: v.slice(11, 16) });
  const [{ date, time }, setParts] = useState(split(value));
  const [seen, setSeen] = useState(value);
  const join = (d: string, t: string) => (d && t ? `${d}T${t}` : '');
  if (value !== seen) {
    setSeen(value);
    if (value !== join(date, time)) setParts(split(value));
  }
  const emit = (d: string, t: string) => { setParts({ date: d, time: t }); setSeen(join(d, t)); onChange(join(d, t)); };

  return (
    <div className="flex gap-2">
      <div className="min-w-0 flex-1"><DateInput {...p} id={id} value={date} onChange={(d) => emit(d, time)} /></div>
      <TimeInput value={time} onChange={(t) => emit(date, t)} />
    </div>
  );
}
