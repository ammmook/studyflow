'use client';

import { useState } from 'react';
import { Agenda } from '@/components/agenda';
import { useApp } from '@/components/app-provider';
import { PageHeader } from '@/components/app-shell';
import { Timetable } from '@/components/timetable';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { SegmentedControl } from '@/components/ui/tabs';
import { DAYS, DAYS_SHORT, toLocal, weekday } from '@/lib/date';
import { courseColor, type CalendarItem } from '@/lib/study';

export function Schedule() {
  const { data, now, today, openForm } = useApp();
  const [view, setView] = useState<'week' | 'day'>('week');
  const [day, setDay] = useState(weekday(today));
  const items: CalendarItem[] = data.slots.filter((s) => s.day === day).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((s) => {
    const c = data.courses.find((x) => x.id === s.course_id);
    return {
      id: s.id, ref: s.id, type: 'class', title: c?.name ?? 'คาบเรียน', start: `${today}T${s.starts_at.slice(0, 5)}`, end: `${today}T${s.ends_at.slice(0, 5)}`,
      place: s.mode === 'online' ? 'ออนไลน์' : s.room, color: courseColor(c), overdue: false, courseId: s.course_id,
    };
  });
  const add = <Button icon="plus" onClick={() => openForm({ kind: 'slot' })}>เพิ่มคาบเรียน</Button>;
  const credits = data.courses.reduce((n, c) => n + c.credits, 0);
  return (
    <>
      <PageHeader title="ตารางเรียน">{add}</PageHeader>
      {data.slots.length ? (
        <>
          <div className="mb-4 flex flex-wrap gap-3">
            <SegmentedControl label="มุมมองตารางเรียน" value={view} onChange={setView} options={[{ value: 'week', label: 'สัปดาห์' }, { value: 'day', label: 'รายวัน' }]} />
            {view === 'day' && (
              <SegmentedControl label="เลือกวัน" value={String(day)} onChange={(v) => setDay(Number(v))} options={DAYS_SHORT.map((label, i) => ({ value: String(i), label }))} />
            )}
          </div>
          {view === 'day' ? (
            <section className="max-w-2xl" aria-label={`วัน${DAYS[day]}`}>
              <h2 className="mb-3 font-semibold">วัน{DAYS[day]}{day === weekday(today) && ' (วันนี้)'}</h2>
              {items.length ? <Agenda items={items} onSelect={(i) => openForm({ kind: 'slot', item: data.slots.find((s) => s.id === i.ref) })} />
                : <p className="text-ink-muted">ไม่มีเรียนในวันนี้</p>}
            </section>
          ) : <Timetable slots={data.slots} courses={data.courses} today={weekday(today)} time={toLocal(now, data.profile.timezone).slice(11)}
            onSelect={(item) => openForm({ kind: 'slot', item })} />}
          <p className="mt-3 text-sm text-ink-muted">สัปดาห์ละ {data.slots.length} คาบ รวม {credits} หน่วยกิต กดที่คาบเพื่อดูรายละเอียดหรือแก้ไข</p>
        </>
      ) : <EmptyState scene="schedule" title="ยังไม่มีคาบเรียน" action={add}>เพิ่มครั้งเดียว คาบจะแสดงทุกสัปดาห์จนสิ้นสุดภาคเรียน</EmptyState>}
    </>
  );
}
