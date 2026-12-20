'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Banner } from '@/components/ui/feedback';
import { Field, Input, Select } from '@/components/ui/form';
import { DAYS } from '@/lib/date';
import { overlaps } from '@/lib/study';
import { slotSchema, type SlotInput } from '@/lib/validations';
import type { ClassSlot } from '@/types';
import { FormFrame } from './form-host';

const MODES = [{ value: 'onsite', label: 'เรียนในห้อง' }, { value: 'online', label: 'ออนไลน์' }, { value: 'hybrid', label: 'ผสม' }];

/** แก้ไขหรือลบคาบเรียน คาบใหม่เพิ่มด้วยการลากวิชาลงตารางในหน้าตารางเรียน */
export function SlotForm({ item, onClose }: { item: ClassSlot; onClose: () => void }) {
  const { data, put, remove, toast } = useApp();
  const { register, handleSubmit, control, formState: { errors } } = useForm<SlotInput>({
    resolver: zodResolver(slotSchema),
    defaultValues: item,
  });
  const [day, starts_at, ends_at, mode] = useWatch({ control, name: ['day', 'starts_at', 'ends_at', 'mode'] });
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name;
  const clash = starts_at && ends_at
    ? data.slots.filter((s) => s.id !== item.id && overlaps(s, { day: Number(day), starts_at, ends_at }))
    : [];

  const modeField = <Field label="รูปแบบ"><Select {...register('mode')} options={MODES} /></Field>;

  const submit = handleSubmit((v) => {
    put('slots', { ...v, id: item.id });
    toast('บันทึกคาบเรียนแล้ว');
    onClose();
  });

  return (
    <FormFrame
      onSubmit={submit} onClose={onClose} submitLabel="บันทึก"
      deleteLabel="ลบคาบเรียน" deleteWarning={`ลบคาบ ${courseName(item.course_id)} วัน${DAYS[item.day]} ใช่ไหม`}
      onDelete={() => { remove('slots', item.id); toast('ลบคาบเรียนแล้ว', () => put('slots', item)); onClose(); }}
      notice={clash.length > 0 && (
        <Banner tone="warning" title="เวลาชนกัน">
          ทับกับ {clash.map((s) => `${courseName(s.course_id)} ${s.starts_at.slice(0, 5)}–${s.ends_at.slice(0, 5)}`).join(', ')} ยังบันทึกได้ถ้าตั้งใจ
        </Banner>
      )}
    >
      <Field label="รายวิชา" required wide error={errors.course_id?.message}>
        <Select {...register('course_id')} options={data.courses.map((c) => ({ value: c.id, label: `${c.code} ${c.name}` }))} />
      </Field>
      <Field label="วัน"><Select {...register('day', { valueAsNumber: true })} options={DAYS.map((label, value) => ({ value, label }))} /></Field>
      {modeField}
      <Field label="เริ่ม" required error={errors.starts_at?.message}><Input type="time" {...register('starts_at')} /></Field>
      <Field label="เลิก" required error={errors.ends_at?.message}><Input type="time" {...register('ends_at')} /></Field>
      {mode !== 'online' && <Field label="ห้องหรืออาคาร" wide={mode === 'onsite'} error={errors.room?.message}><Input {...register('room')} /></Field>}
      {mode !== 'onsite' && <Field label="ลิงก์ห้องเรียนออนไลน์" wide={mode === 'online'} error={errors.link?.message}><Input type="url" placeholder="https://" {...register('link')} /></Field>}
    </FormFrame>
  );
}
