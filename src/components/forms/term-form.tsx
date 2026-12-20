'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { DateInput } from '@/components/ui/date-input';
import { Field, Input, optionsOf, Select } from '@/components/ui/form';
import { addDays } from '@/lib/date';
import { SEMESTER_LABEL, termLabel } from '@/lib/study';
import { newId } from '@/lib/utils';
import { termSchema, type TermInput } from '@/lib/validations';
import type { Term } from '@/types';
import { FormFrame } from './form-host';

export function TermForm({ item, onClose }: { item?: Term; onClose: () => void }) {
  const { data, today, put, remove, setTerm, toast } = useApp();
  const [copy, setCopy] = useState('');
  const { register, handleSubmit, setError, watch, setValue, formState: { errors, isSubmitted } } = useForm<TermInput>({
    resolver: zodResolver(termSchema),
    defaultValues: item ?? { year: Number(today.slice(0, 4)) + 543, semester: '1', starts_on: today, ends_on: addDays(today, 120) },
  });

  const submit = handleSubmit((v) => {
    if (data.terms.some((t) => t.id !== item?.id && t.year === v.year && t.semester === v.semester))
      return setError('semester', { message: 'มีภาคเรียนนี้อยู่แล้ว' });
    const term = { ...v, id: item?.id ?? newId(), is_current: item?.is_current ?? false };
    put('terms', term);
    if (copy) {
      for (const c of data.courses) {
        const id = newId();
        put('courses', { ...c, id, term_id: term.id });
        if (copy === 'slots') for (const s of data.slots) if (s.course_id === c.id) put('slots', { ...s, id: newId(), course_id: id });
      }
    }
    if (!item || item.id === data.term?.id) setTerm(term.id);
    toast(item ? 'บันทึกภาคเรียนแล้ว' : 'เพิ่มภาคเรียนแล้ว');
    onClose();
  });

  return (
    <FormFrame onSubmit={submit} onClose={onClose} submitLabel={item ? 'บันทึก' : 'เพิ่มภาคเรียน'}
      deleteLabel="ลบภาคเรียน" deleteWarning={`ลบ${item ? termLabel(item) : ''} พร้อมรายวิชา ตารางเรียน งาน และกิจกรรมทั้งหมดในภาคเรียนนี้ใช่ไหม กู้คืนไม่ได้`}
      onDelete={item && data.terms.length > 1 ? () => { remove('terms', item.id); toast('ลบภาคเรียนแล้ว'); onClose(); } : undefined}>
      <Field label="ปีการศึกษา (พ.ศ.)" required error={errors.year?.message}><Input type="number" inputMode="numeric" {...register('year', { valueAsNumber: true })} /></Field>
      <Field label="ภาคเรียน" error={errors.semester?.message}><Select {...register('semester')} options={optionsOf(SEMESTER_LABEL)} /></Field>
      <Field label="วันเปิดภาคเรียน" required error={errors.starts_on?.message}><DateInput value={watch('starts_on')} onChange={(v) => setValue('starts_on', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
      <Field label="วันสิ้นสุด" required error={errors.ends_on?.message}><DateInput value={watch('ends_on')} onChange={(v) => setValue('ends_on', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
      {!item && data.term && data.courses.length > 0 && (
        <Field label={`คัดลอกจาก${termLabel(data.term)}`} wide>
          <Select value={copy} onChange={(e) => setCopy(e.target.value)}
            options={[{ value: '', label: 'ไม่คัดลอก' }, { value: 'courses', label: `รายวิชา ${data.courses.length} วิชา` }, { value: 'slots', label: 'รายวิชาและตารางเรียน' }]} />
        </Field>
      )}
    </FormFrame>
  );
}
