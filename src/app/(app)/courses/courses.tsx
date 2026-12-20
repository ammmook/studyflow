'use client';

import { useApp } from '@/components/app-provider';
import { PageHeader } from '@/components/app-shell';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Icon } from '@/components/ui/icon';
import { DAYS, DAYS_SHORT, relativeDue } from '@/lib/date';
import { courseColor, isFinished } from '@/lib/study';

export function Courses() {
  const { data, now, openForm } = useApp();
  const add = <Button icon="plus" onClick={() => openForm({ kind: 'course' })}>เพิ่มรายวิชา</Button>;
  return (
    <>
      <PageHeader title="รายวิชา">{add}</PageHeader>
      {!data.courses.length && <EmptyState scene="courses" title="ยังไม่มีรายวิชาในภาคเรียนนี้" action={add}>เพิ่มรายวิชาก่อน แล้วจึงผูกคาบเรียนและงานเข้ากับวิชา</EmptyState>}
      <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))]">
        {data.courses.map((c) => {
          const slots = data.slots.filter((s) => s.course_id === c.id).sort((a, b) => a.day - b.day);
          const open = data.tasks.filter((t) => t.course_id === c.id && !isFinished(t));
          return (
            <li key={c.id} className="sf-card flex flex-col gap-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: courseColor(c) }} aria-hidden />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] leading-6 font-semibold">{c.name}</h2>
                  <p className="text-sm text-ink-muted">{c.code}, {c.credits} หน่วยกิต{c.instructor && `, ${c.instructor}`}</p>
                  {(c.goal || c.contact) && <p className="text-sm break-words text-ink-muted">{[c.goal && `เป้าหมาย ${c.goal}`, c.contact && `ติดต่อ ${c.contact}`].filter(Boolean).join(', ')}</p>}
                </div>
                <span className="-mt-2 -mr-2 flex shrink-0">
                  {c.link && <a className="sf-iconbtn" href={c.link} target="_blank" rel="noreferrer" aria-label={`เปิดเว็บวิชา ${c.name}`} title="เปิดเว็บวิชา"><Icon name="link" /></a>}
                  <IconButton icon="pencil" label={`แก้ไข ${c.name}`} onClick={() => openForm({ kind: 'course', item: c })} />
                </span>
              </div>
              <ul className="grid gap-1 text-sm">
                {slots.map((s) => (
                  <li key={s.id} className="flex gap-3">
                    <abbr className="w-6 shrink-0 no-underline" title={`วัน${DAYS[s.day]}`}>{DAYS_SHORT[s.day]}</abbr>
                    <span className="font-mono text-[13px]">{s.starts_at.slice(0, 5)}–{s.ends_at.slice(0, 5)}</span>
                    <span className="truncate text-ink-muted">{s.mode === 'online' ? 'ออนไลน์' : s.room}</span>
                  </li>
                ))}
                {!slots.length && <li className="text-ink-muted">ยังไม่มีคาบเรียน</li>}
              </ul>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                <span className="inline-flex items-center gap-1.5 text-ink-muted" title="งานถัดไป">
                  <Icon name={open[0] ? 'tasks' : 'check-circle'} size={16} label={open[0] ? 'งานถัดไป' : undefined} />{open[0] ? relativeDue(open[0].due_at, now, data.profile.timezone) : 'ไม่มีงานค้าง'}
                </span>
                <span className="-mr-2 flex">
                  <Button variant="ghost" size="sm" icon="plus" aria-label={`เพิ่มคาบ ${c.name}`} onClick={() => openForm({ kind: 'slot', courseId: c.id })}>คาบ</Button>
                  <Button variant="ghost" size="sm" icon="plus" aria-label={`เพิ่มงาน ${c.name}`} onClick={() => openForm({ kind: 'task', courseId: c.id })}>งาน</Button>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
