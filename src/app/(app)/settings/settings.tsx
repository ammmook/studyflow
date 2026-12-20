'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRef, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Avatar, PageHeader } from '@/components/app-shell';
import { TOUR_EVENT } from '@/components/tutorial';
import { Button } from '@/components/ui/button';
import { Check, Field, Input, Select, Switch } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { Section } from '@/components/ui/section';
import { profileSchema, TIMEZONES, type ProfileInput } from '@/lib/validations';
import type { Profile } from '@/types';
import { Account } from './account';

const REMIND_DAYS = [[7, '7 วันก่อน'], [3, '3 วันก่อน'], [1, '1 วันก่อน'], [0, 'วันครบกำหนด']] as const;
const ZONE_LABEL: Record<(typeof TIMEZONES)[number], string> = {
  'Asia/Bangkok': 'กรุงเทพฯ', 'Asia/Singapore': 'สิงคโปร์', 'Asia/Tokyo': 'โตเกียว', 'Asia/Seoul': 'โซล', 'Australia/Sydney': 'ซิดนีย์',
  'Europe/London': 'ลอนดอน', 'Europe/Berlin': 'เบอร์ลิน', 'America/New_York': 'นิวยอร์ก', 'America/Los_Angeles': 'ลอสแอนเจลิส',
};

/** ย่อรูปเป็นสี่เหลี่ยมจัตุรัส 256px ก่อนส่ง เพราะ Server Action รับข้อมูลได้ไม่เกิน 1 MB และรูปโปรไฟล์ไม่ต้องใหญ่กว่านี้ */
function toAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      resolve(canvas.toDataURL('image/webp', 0.85)); // เบราว์เซอร์ที่ไม่รองรับ webp จะได้ png แทน ซึ่งสคีมายอมรับทั้งคู่
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable image')); };
    img.src = url;
  });
}

export function Settings() {
  const { data, guest, patch, toast, openForm } = useApp();
  const file = useRef<HTMLInputElement>(null);
  const p = data.profile;
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: p.full_name, timezone: p.timezone as ProfileInput['timezone'] },
  });
  const save = (change: Partial<Profile>) => patch({ profile: { ...p, ...change } });

  function pickAvatar(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(picked.type) || picked.size > 2_000_000) return toast('ใช้รูป PNG, JPG หรือ WebP ขนาดไม่เกิน 2 MB');
    toAvatar(picked)
      .then((avatar) => { save({ avatar }); toast('เปลี่ยนรูปแล้ว'); })
      .catch(() => toast('อ่านรูปไม่ได้ ลองรูปอื่น'));
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <PageHeader title="ตั้งค่า" />
      <Section icon="info" title="วิธีใช้งาน">
        <p className="mb-3 text-sm text-ink-muted">ดูแนะนำการใช้งานอีกครั้ง</p>
        <Button variant="secondary" size="sm" onClick={() => window.dispatchEvent(new Event(TOUR_EVENT))}>ดูแนะนำการใช้งาน</Button>
      </Section>
      <Section icon="user" title="โปรไฟล์">
        <div className="mb-5 flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-2xl font-semibold"><Avatar /></span>
          <div className="flex flex-wrap gap-2">
            <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="เลือกรูปโปรไฟล์" onChange={pickAvatar} />
            <Button variant="secondary" size="sm" onClick={() => file.current?.click()}>เปลี่ยนรูป</Button>
            {p.avatar && <Button variant="ghost" size="sm" onClick={() => save({ avatar: '' })}>ลบรูป</Button>}
          </div>
        </div>
        <form className="sf-form" noValidate onSubmit={handleSubmit((v) => { save(v); toast('บันทึกโปรไฟล์แล้ว'); })}>
          <div className="sf-form-grid">
            <Field label="ชื่อที่ใช้แสดง" required wide="narrow" error={errors.full_name?.message}><Input autoComplete="name" {...register('full_name')} /></Field>
            <Field label="เขตเวลา" wide="narrow" hint="ใช้คำนวณกำหนดส่งและเวลาเตือน">
              <Select {...register('timezone')} options={TIMEZONES.map((value) => ({ value, label: ZONE_LABEL[value] }))} />
            </Field>
          </div>
          <Button type="submit" className="mt-4">บันทึกโปรไฟล์</Button>
        </form>
      </Section>

      <Section icon="bell" title="การแจ้งเตือน">
        <div className="grid gap-5">
          <Switch label="ส่งอีเมลเตือน" checked={p.email_enabled} onChange={(email_enabled) => save({ email_enabled })} />
          <fieldset>
            <legend className="sf-label mb-2">เตือนก่อนกำหนดส่ง</legend>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-8">
              {REMIND_DAYS.map(([day, label]) => (
                <Check key={day} label={label} checked={p.remind_days.includes(day)}
                  onChange={(e) => save({ remind_days: e.target.checked ? [...p.remind_days, day] : p.remind_days.filter((d) => d !== day) })} />
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <Field label="ก่อนกำหนด (ชั่วโมง)" hint="เว้นว่างถ้าไม่ใช้">
              <Input type="number" inputMode="numeric" min={1} max={72} value={p.remind_hours ?? ''}
                onChange={(e) => { const n = Math.trunc(Number(e.target.value)); save({ remind_hours: n >= 1 ? Math.min(72, n) : null }); }} />
            </Field>
            <Field label="เวลาเตือนและส่งสรุป"><Input type="time" value={p.summary_time} onChange={(e) => e.target.value && save({ summary_time: e.target.value })} /></Field>
          </div>
          <Switch label="เตือนก่อนสอบ" checked={p.remind_exam} onChange={(remind_exam) => save({ remind_exam })} />
          <Switch label="เตือนเมื่อหลายงานครบกำหนดวันเดียวกัน" checked={p.remind_busy} onChange={(remind_busy) => save({ remind_busy })} />
          <Switch label="สรุปแผนประจำวันทางอีเมล" checked={p.daily_summary} onChange={(daily_summary) => save({ daily_summary })} />
          <Switch label="สรุปภาระงานประจำสัปดาห์ทางอีเมล" description="ส่งทุกวันจันทร์" checked={p.weekly_summary} onChange={(weekly_summary) => save({ weekly_summary })} />
          <Switch label="เตือนเมื่อเลยกำหนด" checked={p.remind_overdue} onChange={(remind_overdue) => save({ remind_overdue })} />
          <Switch label="งดส่งอีเมลช่วงกลางคืน" checked={p.quiet_start !== null}
            onChange={(on) => save(on ? { quiet_start: '22:00', quiet_end: '07:00' } : { quiet_start: null, quiet_end: null })} />
          {p.quiet_start !== null && (
            <div className="grid max-w-sm grid-cols-2 gap-4">
              <Field label="ตั้งแต่"><Input type="time" value={p.quiet_start} onChange={(e) => e.target.value && save({ quiet_start: e.target.value })} /></Field>
              <Field label="ถึง"><Input type="time" value={p.quiet_end ?? '07:00'} onChange={(e) => e.target.value && save({ quiet_end: e.target.value })} /></Field>
            </div>
          )}
        </div>
      </Section>

      <button type="button" className="flex min-h-16 items-center gap-3 rounded-[14px] border border-line bg-surface px-4 text-left sm:px-5" onClick={() => openForm({ kind: 'terms' })}>
        <Icon name="calendar" size={22} className="text-brand" /><span className="flex-1 font-semibold">ภาคเรียน</span><Icon name="chevron-right" size={20} className="text-ink-muted" />
      </button>
      {!guest && <Account />}
      <p className="text-sm"><Link href="/privacy" className="text-brand underline underline-offset-2">นโยบายความเป็นส่วนตัว</Link></p>
    </div>
  );
}
