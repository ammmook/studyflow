'use client';

import { useState, type FormEventHandler, type ReactNode } from 'react';
import { useApp } from '@/components/app-provider';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Icon, type IconName } from '@/components/ui/icon';
import { shortDate } from '@/lib/date';
import { termLabel, termStatus } from '@/lib/study';
import type { ClassSlot, Course, EventCategory, StudyEvent, Task, Term } from '@/types';
import { CourseForm } from './course-form';
import { EventForm } from './event-form';
import { SlotForm } from './slot-form';
import { TaskForm } from './task-form';
import { TermForm } from './term-form';

/** คำขอเปิดกล่อง: ส่ง item มาด้วยเมื่อต้องการแก้ไข */
export type FormRequest =
  | { kind: 'add'; date?: string }
  | { kind: 'task'; item?: Task; date?: string; courseId?: string }
  | { kind: 'course'; item?: Course }
  | { kind: 'slot'; item?: ClassSlot; courseId?: string }
  | { kind: 'event'; item?: StudyEvent; date?: string; category?: EventCategory }
  | { kind: 'term'; item?: Term }
  | { kind: 'terms' };

const TITLE: Record<FormRequest['kind'], [string, string]> = {
  add: ['เพิ่มรายการ', ''],
  task: ['เพิ่มงาน', 'แก้ไขงาน'],
  course: ['เพิ่มรายวิชา', 'แก้ไขรายวิชา'],
  slot: ['เพิ่มคาบเรียน', 'แก้ไขคาบเรียน'],
  event: ['เพิ่มกิจกรรม', 'แก้ไขกิจกรรม'],
  term: ['เพิ่มภาคเรียน', 'แก้ไขภาคเรียน'],
  terms: ['ภาคเรียน', ''],
};

export function FormHost({ request, onClose }: { request: FormRequest | null; onClose: () => void }) {
  if (!request) return null;
  const editing = 'item' in request && Boolean(request.item);
  return (
    <Dialog open onClose={onClose} title={TITLE[request.kind][editing ? 1 : 0]} wide={!['add', 'terms'].includes(request.kind)}>
      {request.kind === 'add' && <AddMenu date={request.date} />}
      {request.kind === 'terms' && <TermList onClose={onClose} />}
      {request.kind === 'task' && <TaskForm {...request} onClose={onClose} />}
      {request.kind === 'course' && <CourseForm {...request} onClose={onClose} />}
      {request.kind === 'slot' && <SlotForm {...request} onClose={onClose} />}
      {request.kind === 'event' && <EventForm {...request} onClose={onClose} />}
      {request.kind === 'term' && <TermForm {...request} onClose={onClose} />}
    </Dialog>
  );
}

const ROW = 'flex min-h-14 w-full items-center gap-3 rounded-[10px] border border-line px-4 py-2 text-left hover:border-line-strong hover:bg-subtle';

function AddMenu({ date }: { date?: string }) {
  const { openForm } = useApp();
  const items: { icon: IconName; label: string; hint: string; form: FormRequest }[] = [
    { icon: 'tasks', label: 'งานที่ต้องส่ง', hint: 'มีกำหนดส่ง', form: { kind: 'task', date } },
    { icon: 'exam', label: 'วันสอบ', hint: 'เตือนล่วงหน้าก่อนสอบ', form: { kind: 'event', date, category: 'exam' } },
    { icon: 'calendar', label: 'กิจกรรมหรือนัดหมาย', hint: 'ประชุมกลุ่ม ชมรม ธุระส่วนตัว', form: { kind: 'event', date } },
    { icon: 'book', label: 'แผนอ่านหนังสือ', hint: 'กันเวลาอ่านไว้ในปฏิทิน', form: { kind: 'event', date, category: 'study' } },
    { icon: 'clock', label: 'คาบเรียน', hint: 'ซ้ำทุกสัปดาห์จนจบภาคเรียน', form: { kind: 'slot' } },
    { icon: 'book', label: 'รายวิชา', hint: 'รหัส ชื่อวิชา และอาจารย์', form: { kind: 'course' } },
  ];
  return (
    <div className="mt-2 grid gap-2">
      {items.map((i) => (
        <button key={i.label} type="button" className={ROW} onClick={() => openForm(i.form)}>
          <Icon name={i.icon} size={22} className="text-brand" />
          <span className="grid"><b className="font-medium">{i.label}</b><span className="text-[13px] leading-5 text-ink-muted">{i.hint}</span></span>
        </button>
      ))}
    </div>
  );
}

function TermList({ onClose }: { onClose: () => void }) {
  const { data, today, setTerm, openForm } = useApp();
  return (
    <div className="mt-2 grid gap-2">
      {data.terms.map((t) => {
        const current = t.id === data.term?.id;
        return (
          <div key={t.id} className="flex items-center gap-2">
            <button type="button" aria-pressed={current} className={`${ROW} ${current ? 'border-brand bg-brand-soft hover:border-brand hover:bg-brand-soft' : ''}`}
              onClick={() => { setTerm(t.id); onClose(); }}>
              <span className="grid flex-1">
                <b className="font-medium">{termLabel(t)}</b>
                <span className="text-[13px] leading-5 text-ink-muted">{termStatus(t, today)} {shortDate(t.starts_on)} ถึง {shortDate(t.ends_on)}</span>
              </span>
              {current && <Icon name="check" label="กำลังใช้งาน" className="text-brand" />}
            </button>
            <Button variant="ghost" onClick={() => openForm({ kind: 'term', item: t })}>แก้ไข</Button>
          </div>
        );
      })}
      <Button variant="secondary" icon="plus" onClick={() => openForm({ kind: 'term' })}>เพิ่มภาคเรียน</Button>
    </div>
  );
}

/** โครงฟอร์มร่วม: ช่องกรอก 2 คอลัมน์ทุกขนาดจอ ปุ่มบันทึก และการยืนยันก่อนลบ */
export function FormFrame({ onSubmit, submitLabel, onDelete, deleteLabel, deleteWarning, onClose, onDuplicate, notice, after, children }: {
  onSubmit: FormEventHandler; submitLabel: string; onClose: () => void;
  onDuplicate?: () => void; onDelete?: () => void; deleteLabel?: string; deleteWarning?: string;
  notice?: ReactNode; after?: ReactNode; children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <>
        <p>{deleteWarning}</p>
        <div className="sf-dialog-actions">
          <Button variant="secondary" autoFocus onClick={() => setConfirming(false)}>ไม่ลบ</Button>
          <Button variant="danger" onClick={onDelete}>{deleteLabel}</Button>
        </div>
      </>
    );
  }
  return (
    <div className="sf-form mt-2">
      <form onSubmit={onSubmit} noValidate>
        <div className="sf-form-grid">{children}</div>
        {notice && <div className="mt-4">{notice}</div>}
        {after}
        <div className="sf-dialog-actions">
          {onDelete && <Button variant="ghost" className="text-danger sm:mr-auto" onClick={() => setConfirming(true)}>{deleteLabel}</Button>}
          {onDuplicate && <Button variant="ghost" onClick={onDuplicate}>ทำสำเนา</Button>}
          <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button type="submit">{submitLabel}</Button>
        </div>
      </form>
    </div>
  );
}
