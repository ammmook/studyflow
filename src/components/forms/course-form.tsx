'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { newId } from '@/lib/utils';
import { courseSchema, type CourseInput } from '@/lib/validations';
import type { Course } from '@/types';
import { FormFrame } from './form-host';

const COLORS = ['เขียว', 'น้ำเงิน', 'ส้ม', 'ม่วง', 'ชมพู', 'เขียวขี้ม้า', 'ฟ้าทะเล', 'แดง', 'เหลืองทอง', 'คราม', 'น้ำตาล', 'เทาน้ำเงิน'];
const GOALS = ['', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D'];

export function CourseForm({ item, onClose }: { item?: Course; onClose: () => void }) {
  const { data, put, remove, toast, openForm } = useApp();
  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<CourseInput>({
    resolver: zodResolver(courseSchema),
    defaultValues: item ?? { code: '', name: '', instructor: '', contact: '', goal: '', credits: 3, color: (data.courses.length % COLORS.length) + 1, link: '', note: '' },
  });
  const color = useWatch({ control, name: 'color' });

  const submit = handleSubmit((v) => {
    if (!data.term) return openForm({ kind: 'term' });
    put('courses', { ...v, id: item?.id ?? newId(), term_id: item?.term_id ?? data.term.id });
    toast(item ? 'บันทึกรายวิชาแล้ว' : 'เพิ่มรายวิชาแล้ว');
    onClose();
  });

  return (
    <FormFrame
      onSubmit={submit} onClose={onClose} submitLabel={item ? 'บันทึก' : 'เพิ่มรายวิชา'}
      deleteLabel="ลบรายวิชา" deleteWarning={`ลบ “${item?.name}” และคาบเรียนของวิชานี้ใช่ไหม งานที่เคยบันทึกไว้จะยังอยู่`}
      onDelete={item && (() => { remove('courses', item.id); toast('ลบรายวิชาแล้ว'); onClose(); })}
    >
      <Field label="รหัสวิชา" required error={errors.code?.message}><Input placeholder="เช่น CS341" {...register('code')} /></Field>
      <Field label="หน่วยกิต" error={errors.credits?.message}><Input type="number" inputMode="numeric" min={0} max={12} {...register('credits', { valueAsNumber: true })} /></Field>
      <Field label="ชื่อวิชา" required wide error={errors.name?.message}><Input {...register('name')} /></Field>
      <Field label="อาจารย์ผู้สอน" error={errors.instructor?.message}><Input {...register('instructor')} /></Field>
      <Field label="ติดต่ออาจารย์" error={errors.contact?.message}><Input placeholder="อีเมลหรือ LINE" {...register('contact')} /></Field>
      <Field label="ลิงก์รายวิชา" error={errors.link?.message}><Input type="url" placeholder="https://" {...register('link')} /></Field>
      <Field label="เป้าหมายเกรด"><Select {...register('goal')} options={GOALS.map((value) => ({ value, label: value || 'ไม่ระบุ' }))} /></Field>
      <div className="sf-field sf-span-2">
        <span className="sf-label" id="course-color">สีประจำวิชา</span>
        <div role="radiogroup" aria-labelledby="course-color" className="flex flex-wrap gap-2">
          {COLORS.map((name, i) => (
            <label key={name} title={name} className="grid size-11 cursor-pointer place-items-center rounded-full has-checked:ring-2 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-brand">
              <input type="radio" name="course-color" className="sr-only" aria-label={name} checked={color === i + 1} onChange={() => setValue('color', i + 1)} />
              <span className="size-8 rounded-full" style={{ background: `var(--course-${i + 1})` }} />
            </label>
          ))}
        </div>
      </div>
      <Field label="หมายเหตุ" wide error={errors.note?.message}><Textarea {...register('note')} /></Field>
    </FormFrame>
  );
}
