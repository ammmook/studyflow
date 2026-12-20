'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Button, IconButton } from '@/components/ui/button';
import { DateInput, DateTimeInput } from '@/components/ui/date-input';
import { Check, Field, Input, optionsOf, Select, Textarea } from '@/components/ui/form';
import { addDays, toLocal, toUtc } from '@/lib/date';
import { isFinished, KIND_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/lib/study';
import { newId } from '@/lib/utils';
import { taskSchema, type TaskInput } from '@/lib/validations';
import type { Task } from '@/types';
import { FormFrame } from './form-host';

const { overdue: _o, soon: _s, ...STATUSES } = STATUS_LABEL;

export function TaskForm({ item, date, courseId, onClose }: { item?: Task; date?: string; courseId?: string; onClose: () => void }) {
  const { data, today, put, remove, toast, openForm } = useApp();
  const tz = data.profile.timezone;
  const [subtasks, setSubtasks] = useState(item?.subtasks ?? []);
  const [draft, setDraft] = useState('');
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitted } } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: item
      ? { ...item, course_id: item.course_id ?? '', due: toLocal(item.due_at, tz) }
      : {
          title: '', course_id: courseId ?? '', due: `${date ?? addDays(today, 7)}T23:59`, kind: 'individual',
          priority: 'medium', status: 'todo', details: '', link: '', pinned: false,
          assigned_on: today, full_score: null, submit_via: '', doc_link: '', members: '',
        },
  });

  const extraError = errors.assigned_on ?? errors.full_score ?? errors.submit_via ?? errors.doc_link ?? errors.members;
  const [extra, setExtra] = useState(Boolean(item && (item.full_score !== null || item.submit_via || item.doc_link || item.members)));

  function duplicate() {
    if (!item) return;
    put('tasks', {
      ...item, id: newId(), title: `${item.title} (สำเนา)`.slice(0, 160), status: 'todo', submitted_at: null, pinned: false,
      subtasks: item.subtasks.map((s) => ({ ...s, id: newId(), done: false })),
    });
    toast('ทำสำเนางานแล้ว');
    onClose();
  }

  function addSubtask() {
    const title = draft.trim();
    if (!title) return;
    setSubtasks((s) => [...s, { id: newId(), title, done: false, created_at: new Date().toISOString() }]);
    setDraft('');
  }

  const submit = handleSubmit(({ due, course_id, ...v }) => {
    if (!data.term) return openForm({ kind: 'term' });
    put('tasks', {
      ...v, id: item?.id ?? newId(), term_id: item?.term_id ?? data.term.id, course_id: course_id || null, due_at: toUtc(due, tz), subtasks,
      submitted_at: isFinished(v) ? (item?.submitted_at ?? new Date().toISOString()) : null,
    });
    toast(item ? 'บันทึกงานแล้ว' : 'เพิ่มงานแล้ว');
    onClose();
  });

  return (
    <FormFrame
      onSubmit={submit} onClose={onClose} submitLabel={item ? 'บันทึก' : 'เพิ่มงาน'}
      deleteLabel="ลบงาน" deleteWarning={`ลบ “${item?.title}” พร้อมงานย่อยทั้งหมดใช่ไหม`}
      onDuplicate={item && duplicate}
      onDelete={item && (() => { remove('tasks', item.id); toast('ลบงานแล้ว', () => put('tasks', item)); onClose(); })}
      after={
        <fieldset className="mt-5 border-t border-line pt-4">
          <legend className="sf-label float-left mb-2 w-full">งานย่อย</legend>
          <div className="clear-both grid gap-1">
            {subtasks.map((s) => (
              <div key={s.id} className="flex min-h-10 items-center justify-between gap-2">
                <Check label={s.title} checked={s.done}
                  onChange={() => setSubtasks((all) => all.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} />
                <IconButton icon="x" label={`ลบงานย่อย ${s.title}`} onClick={() => setSubtasks((all) => all.filter((x) => x.id !== s.id))} />
              </div>
            ))}
            <div className="flex gap-2">
              <Input aria-label="ชื่องานย่อย" placeholder="เช่น หาข้อมูลอ้างอิง" maxLength={160} value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addSubtask(); } }} />
              <Button variant="secondary" onClick={addSubtask}>เพิ่ม</Button>
            </div>
          </div>
        </fieldset>
      }
    >
      <Field label="ชื่องาน" required wide error={errors.title?.message}><Input {...register('title')} /></Field>
      <Field label="รายวิชา" wide="narrow">
        <Select {...register('course_id')} options={[{ value: '', label: 'ไม่ระบุวิชา' }, ...data.courses.map((c) => ({ value: c.id, label: `${c.code} ${c.name}` }))]} />
      </Field>
      <Field label="กำหนดส่ง" required wide="narrow" error={errors.due?.message}><DateTimeInput value={watch('due')} onChange={(v) => setValue('due', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
      <Field label="ความสำคัญ"><Select {...register('priority')} options={optionsOf(PRIORITY_LABEL)} /></Field>
      <Field label="สถานะ"><Select {...register('status')} options={optionsOf(STATUSES)} /></Field>
      <Field label="ประเภทงาน"><Select {...register('kind')} options={optionsOf(KIND_LABEL)} /></Field>
      <Field label="ลิงก์ส่งงาน" error={errors.link?.message}><Input type="url" placeholder="https://" {...register('link')} /></Field>
      <Field label="รายละเอียด" wide error={errors.details?.message}><Textarea {...register('details')} /></Field>
      <details className="sf-span-2 rounded-[10px] border border-line" open={extra || Boolean(extraError)} onToggle={(e) => setExtra(e.currentTarget.open)}>
        <summary className="flex min-h-11 items-center px-3 font-medium">คะแนน กลุ่ม และเอกสาร</summary>
        <div className="sf-form-grid px-3 pt-1 pb-3">
          <Field label="วันที่ได้รับงาน" error={errors.assigned_on?.message}><DateInput value={watch('assigned_on')} onChange={(v) => setValue('assigned_on', v, { shouldDirty: true, shouldValidate: isSubmitted })} /></Field>
          <Field label="คะแนนเต็ม" error={errors.full_score?.message}>
            <Input type="number" inputMode="decimal" min={0} max={1000} step="any" {...register('full_score', { setValueAs: (v) => (v === '' || v === null ? null : Number(v)) })} />
          </Field>
          <Field label="ช่องทางส่ง" error={errors.submit_via?.message}><Input placeholder="เช่น Classroom" {...register('submit_via')} /></Field>
          <Field label="ลิงก์เอกสาร" error={errors.doc_link?.message}><Input type="url" placeholder="https://" {...register('doc_link')} /></Field>
          <Field label="สมาชิกในกลุ่ม" wide error={errors.members?.message}><Input placeholder="คั่นชื่อด้วยจุลภาค" {...register('members')} /></Field>
        </div>
      </details>
      <div className="sf-span-2"><Check label="ปักหมุดงานนี้" {...register('pinned')} /></div>
    </FormFrame>
  );
}
