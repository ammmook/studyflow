'use client';

import { useState, type CSSProperties } from 'react';
import { Agenda } from '@/components/agenda';
import { CourseTray } from '@/components/course-tray';
import { useSlotDnd } from '@/components/slot-dnd';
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
  const [tray, setTray] = useState(false);
  const dnd = useSlotDnd();
  const closeTray = () => { dnd.reset(); setTray(false); };
  const items: CalendarItem[] = data.slots.filter((s) => s.day === day).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((s) => {
    const c = data.courses.find((x) => x.id === s.course_id);
    return {
      id: s.id, ref: s.id, type: 'class', title: c?.name ?? 'คาบเรียน', start: `${today}T${s.starts_at.slice(0, 5)}`, end: `${today}T${s.ends_at.slice(0, 5)}`,
      place: s.mode === 'online' ? 'ออนไลน์' : s.room, color: courseColor(c), overdue: false, courseId: s.course_id,
    };
  });
  const arrange = data.courses.length > 0 && !tray && <Button icon="plus" data-tour="arrange" onClick={() => { setView('week'); setTray(true); }}>เพิ่มคาบเรียน</Button>;
  const credits = data.courses.reduce((n, c) => n + c.credits, 0);
  return (
    <>
      <PageHeader title="ตารางเรียน">{arrange}</PageHeader>
      {data.slots.length || tray ? (
        <>
          {tray && <CourseTray courses={data.courses} slots={data.slots} armed={dnd.armed} onDown={dnd.chipDown} onToggle={dnd.toggle} onClose={closeTray} />}
          <div className="mb-4 flex flex-wrap gap-3">
            {!tray && <SegmentedControl label="มุมมองตารางเรียน" value={view} onChange={setView} options={[{ value: 'week', label: 'สัปดาห์' }, { value: 'day', label: 'รายวัน' }]} />}
            {view === 'day' && (
              <SegmentedControl label="เลือกวัน" value={String(day)} onChange={(v) => setDay(Number(v))} options={DAYS_SHORT.map((label, i) => ({ value: String(i), label }))} />
            )}
          </div>
          {view === 'day' && !tray ? (
            <section className="max-w-2xl" aria-label={`วัน${DAYS[day]}`}>
              <h2 className="mb-3 font-semibold">วัน{DAYS[day]}{day === weekday(today) && ' (วันนี้)'}</h2>
              {items.length ? <Agenda items={items} onSelect={(i) => { const item = data.slots.find((s) => s.id === i.ref); if (item) openForm({ kind: 'slot', item }); }} />
                : <p className="text-ink-muted">ไม่มีเรียนในวันนี้</p>}
            </section>
          ) : <Timetable slots={data.slots} courses={data.courses} today={weekday(today)} time={toLocal(now, data.profile.timezone).slice(11)}
            edit={tray ? dnd.edit : undefined}
            onSelect={(item) => !dnd.justDragged() && openForm({ kind: 'slot', item })} />}
          <p className="mt-3 text-sm text-ink-muted">สัปดาห์ละ {data.slots.length} คาบ รวม {credits} หน่วยกิต {tray ? 'ลากคาบเพื่อย้าย ลากขอบขวาเพื่อปรับความยาว กดที่คาบเพื่อแก้ไขห้องหรือรูปแบบ' : 'กดที่คาบเพื่อดูรายละเอียดหรือแก้ไข'}</p>
        </>
      ) : <EmptyState scene="schedule" title="ยังไม่มีคาบเรียน" action={arrange || <Button icon="plus" onClick={() => openForm({ kind: 'course' })}>เพิ่มรายวิชา</Button>}>
        {data.courses.length ? 'ลากวิชามาวางบนตาราง ลงครั้งเดียว คาบจะแสดงทุกสัปดาห์จนสิ้นสุดภาคเรียน' : 'เพิ่มรายวิชาก่อน แล้วลากวิชามาวางบนตารางเพื่อลงคาบเรียน'}
      </EmptyState>}
      {dnd.float && <div className="sf-float" style={{ left: dnd.float.x, top: dnd.float.y, '--c': dnd.float.color } as CSSProperties}>{dnd.float.name}</div>}
    </>
  );
}
