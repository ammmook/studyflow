'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Banner } from '@/components/ui/feedback';
import { DateTimeInput } from '@/components/ui/date-input';
import { Field, Input, optionsOf, Select, Textarea } from '@/components/ui/form';
import { toLocal, toUtc } from '@/lib/date';
import { CATEGORY_LABEL, clashes } from '@/lib/study';
import { newId } from '@/lib/utils';
import { eventSchema, type EventInput } from '@/lib/validations';
import type { EventCategory, StudyEvent } from '@/types';
import { FormFrame } from './form-host';

export function EventForm({ item, date, category = 'meeting', onClose }: { item?: StudyEvent; date?: string; category?: EventCategory; onClose: () => void }) {
  const { data, now, today, put, remove, toast, openForm } = useApp();
  const tz = data.profile.timezone;
  const { register, handleSubmit, control, setValue, formState: { errors, isSubmitted } } = useForm<EventInput>({
    resolver: zodResolver(eventSchema),
    defaultValues: item
      ? { ...item, start: toLocal(item.starts_at, tz), end: toLocal(item.ends_at, tz) }
      : { title: '', category, start: `${date ?? today}T17:00`, end: `${date ?? today}T18:00`, place: '', note: '' },
  });
  const [start, end] = useWatch({ control, name: ['start', 'end'] });
  const clash = clashes(data, now, start, end, item && `event:${item.id}`);

  const submit = handleSubmit(({ start, end, ...v }) => {
    if (!data.term) return openForm({ kind: 'term' });
    put('events', { ...v, id: item?.id ?? newId(), term_id: item?.term_id ?? data.term.id, starts_at: toUtc(start, tz), ends_at: toUtc(end, tz) });
    toast(item ? 'บันทึกกิจกรรมแล้ว' : 'เพิ่มกิจกรรมแล้ว');
    onClose();
  });

  return (
    <FormFrame
      onSubmit={submit} onClose={onClose} submitLabel={item ? 'บันทึก' : 'เพิ่มกิจกรรม'}
      deleteLabel="ลบกิจกรรม" deleteWarning={`ลบ “${item?.title}” ใช่ไหม`}
      onDelete={item && (() => { remove('events', item.id); toast('ลบกิจกรรมแล้ว', () => put('events', item)); onClose(); })}
      notice={clash.length > 0 && (
        <Banner tone="warning" title="เวลาชนกัน">
          ทับกับ {[...new Set(clash.map((i) => i.title))].slice(0, 3).join(', ')} ยังบันทึกได้ถ้าตั้งใจ
        </Banner>
      )}
    >
      <Field label="ชื่อกิจกรรม" required wide error={errors.title?.message}><Input {...register('title')} /></Field>
      <Field label="ประเภท"><Select {...register('category')} options={optionsOf(CATEGORY_LABEL)} /></Field>
      <Field label="สถานที่" error={errors.place?.message}><Input {...register('place')} /></Field>
      <Field label="เริ่ม" required wide="narrow" error={errors.start?.message}><DateTimeInput value={start} onChange={(v) => setValue('start', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
      <Field label="สิ้นสุด" required wide="narrow" error={errors.end?.message}><DateTimeInput value={end} onChange={(v) => setValue('end', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
      <Field label="หมายเหตุ" wide error={errors.note?.message}><Textarea {...register('note')} /></Field>
    </FormFrame>
  );
}
