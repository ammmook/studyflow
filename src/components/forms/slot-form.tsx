'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Button } from '@/components/ui/button';
import { Banner, EmptyState } from '@/components/ui/feedback';
import { Field, Input, Select } from '@/components/ui/form';
import { DAYS } from '@/lib/date';
import { overlaps } from '@/lib/study';
import { newId } from '@/lib/utils';
import { slotSchema, type SlotInput } from '@/lib/validations';
import type { ClassSlot } from '@/types';
import { FormFrame } from './form-host';

const MODES = [{ value: 'onsite', label: 'เรียนในห้อง' }, { value: 'online', label: 'ออนไลน์' }, { value: 'hybrid', label: 'ผสม' }];

export function SlotForm({ item, courseId, onClose }: { item?: ClassSlot; courseId?: string; onClose: () => void }) {
  const { data, put, remove, toast, openForm } = useApp();
  const { register, handleSubmit, control, formState: { errors } } = useForm<SlotInput>({
    resolver: zodResolver(slotSchema),
    defaultValues: item ?? { course_id: courseId ?? data.courses[0]?.id ?? '', day: 0, starts_at: '09:00', ends_at: '12:00', mode: 'onsite', room: '', link: '' },
  });
  const [day, starts_at, ends_at, mode] = useWatch({ control, name: ['day', 'starts_at', 'ends_at', 'mode'] });

  if (!data.courses.length) {
    return (
      <EmptyState title="ยังไม่มีรายวิชา" compact action={<Button onClick={() => openForm({ kind: 'course' })}>เพิ่มรายวิชา</Button>}>
        คาบเรียนต้องผูกกับรายวิชา เพิ่มวิชาแรกก่อนแล้วกลับมาเพิ่มคาบ
      </EmptyState>
    );
  }

  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name;
  const clash = starts_at && ends_at
    ? data.slots.filter((s) => s.id !== item?.id && overlaps(s, { day: Number(day), starts_at, ends_at }))
    : [];

  const submit = handleSubmit((v) => {
    put('slots', { ...v, id: item?.id ?? newId() });
    toast(item ? 'บันทึกคาบเรียนแล้ว' : 'เพิ่มคาบเรียนแล้ว');
    onClose();
  });

  return (
    <FormFrame
      onSubmit={submit} onClose={onClose} submitLabel={item ? 'บันทึก' : 'เพิ่มคาบเรียน'}
      deleteLabel="ลบคาบเรียน" deleteWarning={`ลบคาบ ${item ? `${courseName(item.course_id)} วัน${DAYS[item.day]}` : ''} ใช่ไหม`}
      onDelete={item && (() => { remove('slots', item.id); toast('ลบคาบเรียนแล้ว', () => put('slots', item)); onClose(); })}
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
      <Field label="รูปแบบ"><Select {...register('mode')} options={MODES} /></Field>
      <Field label="เริ่ม" required error={errors.starts_at?.message}><Input type="time" {...register('starts_at')} /></Field>
      <Field label="เลิก" required error={errors.ends_at?.message}><Input type="time" {...register('ends_at')} /></Field>
      {mode !== 'online' && <Field label="ห้องหรืออาคาร" wide={mode === 'onsite'} error={errors.room?.message}><Input {...register('room')} /></Field>}
      {mode !== 'onsite' && <Field label="ลิงก์ห้องเรียนออนไลน์" wide={mode === 'online'} error={errors.link?.message}><Input type="url" placeholder="https://" {...register('link')} /></Field>}
    </FormFrame>
  );
}
