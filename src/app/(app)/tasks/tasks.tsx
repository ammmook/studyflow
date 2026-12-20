'use client';

import { useState } from 'react';
import { useApp } from '@/components/app-provider';
import { PageHeader } from '@/components/app-shell';
import { TaskItem } from '@/components/task-item';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Filters } from '@/components/ui/filters';
import { Field, Input, Select } from '@/components/ui/form';
import { SegmentedControl } from '@/components/ui/tabs';
import { addDays, toLocal } from '@/lib/date';
import { displayStatus, isFinished, PRIORITY_RANK } from '@/lib/study';
import type { Task } from '@/types';

type Show = 'open' | 'finished' | 'all';
type Sort = 'due' | 'priority' | 'course' | 'title';
const SORT: Record<Sort, string> = { due: 'ตามกำหนดส่ง', priority: 'ตามความสำคัญ', course: 'ตามวิชา', title: 'ตามชื่อ' };

export function Tasks({ initialShow }: { initialShow: Show }) {
  const { data, now, today, openForm, setTaskStatus } = useApp();
  const [show, setShow] = useState<Show>(initialShow);
  const [course, setCourse] = useState('');
  const [sort, setSort] = useState<Sort>('due');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const tz = data.profile.timezone;

  const q = query.trim().toLowerCase();
  const filtered = data.tasks.filter((t) =>
    (show === 'all' || isFinished(t) === (show === 'finished')) && (!course || t.course_id === course) &&
    (!q || `${t.title} ${t.details}`.toLowerCase().includes(q)));

  const week = addDays(today, 7);
  const groupOf = (t: Task) => {
    if (isFinished(t)) return 'ส่งแล้ว';
    if (displayStatus(t, now) === 'overdue') return 'เลยกำหนด';
    return toLocal(t.due_at, tz).slice(0, 10) <= week ? 'ภายใน 7 วัน' : 'หลังจากนั้น';
  };
  const courseName = (t: Task) => data.courses.find((c) => c.id === t.course_id)?.name ?? '';
  const compare = (a: Task, b: Task) =>
    Number(b.pinned) - Number(a.pinned) ||
    (sort === 'priority' ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      : sort === 'course' ? courseName(a).localeCompare(courseName(b), 'th')
        : sort === 'title' ? a.title.localeCompare(b.title, 'th') : 0) ||
    a.due_at.localeCompare(b.due_at);
  const groups = ['เลยกำหนด', 'ภายใน 7 วัน', 'หลังจากนั้น', 'ส่งแล้ว']
    .map((name) => ({ name, tasks: filtered.filter((t) => groupOf(t) === name).sort(compare) }))
    .filter((g) => g.tasks.length);

  const add = <Button icon="plus" onClick={() => openForm({ kind: 'task', courseId: course || undefined })}>เพิ่มงาน</Button>;
  return (
    <>
      <PageHeader title="งานที่ต้องส่ง">{add}</PageHeader>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SegmentedControl label="แสดงงาน" value={show} onChange={setShow}
          options={[{ value: 'open', label: 'ยังไม่เสร็จ' }, { value: 'finished', label: 'ส่งแล้ว' }, { value: 'all', label: 'ทั้งหมด' }]} />
        <div className="ml-auto flex gap-1">
          <IconButton icon={searching ? 'x' : 'search'} label={searching ? 'ปิดการค้นหา' : 'ค้นหางาน'} aria-expanded={searching} onClick={() => { setSearching(!searching); setQuery(''); }} />
          <Filters count={Number(course !== '') + Number(sort !== 'due')} onClear={() => { setCourse(''); setSort('due'); }}>
            <Field label="รายวิชา"><Select value={course} onChange={(e) => setCourse(e.target.value)}
            options={[{ value: '', label: 'ทุกวิชา' }, ...data.courses.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
            <Field label="เรียงลำดับ"><Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} options={Object.entries(SORT).map(([value, label]) => ({ value, label }))} /></Field>
          </Filters>
        </div>
        {searching && <div className="w-full"><Input type="search" autoFocus aria-label="ค้นหางาน" placeholder="ค้นหางาน" value={query} onChange={(e) => setQuery(e.target.value)} /></div>}
      </div>

      <div className="grid gap-8">
        {groups.map((g) => (
          <section key={g.name} aria-label={g.name}>
            <h2 className="mb-3 font-semibold">{g.name} <span className="font-mono text-sm font-medium text-ink-muted">{g.tasks.length}</span></h2>
            <div className="sf-tasklist">
              {g.tasks.map((t) => (
                <TaskItem key={t.id} task={t} course={data.courses.find((c) => c.id === t.course_id)} now={now} tz={tz}
                  onToggle={() => setTaskStatus(t, isFinished(t) ? 'doing' : 'done')} onOpen={() => openForm({ kind: 'task', item: t })} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {!groups.length && (q || course ? (
        <EmptyState art="search" title="ไม่พบงานที่ตรงกับตัวกรอง" action={<Button variant="secondary" onClick={() => { setQuery(''); setCourse(''); }}>ล้างตัวกรอง</Button>}>
          ลองใช้คำค้นที่สั้นลง หรือเลือกทุกวิชา
        </EmptyState>
      ) : show === 'finished' ? (
        <EmptyState title="ยังไม่มีงานที่ส่งแล้ว">งานที่ทำเครื่องหมายว่าเสร็จจะมาอยู่ที่นี่</EmptyState>
      ) : (
        <EmptyState art="done" title="ไม่มีงานค้างแล้ว" action={add}>เมื่อได้รับงานใหม่ เพิ่มไว้ที่นี่พร้อมกำหนดส่ง</EmptyState>
      ))}
    </>
  );
}
