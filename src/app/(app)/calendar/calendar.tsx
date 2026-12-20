'use client';

import type { EventContentArg, EventDropArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Agenda, ITEM_TYPE } from '@/components/agenda';
import { useApp } from '@/components/app-provider';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Filters } from '@/components/ui/filters';
import { Field, Select } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/tabs';
import { useOpenItem } from '@/hooks';
import { addDays, DAYS, DAYS_SHORT, longDate, MONTHS, shortDate, toLocal, toUtc, weekday } from '@/lib/date';
import { calendarItems, isFinished, PRIORITY_LABEL, STATUS_LABEL, type CalendarItem } from '@/lib/study';

type View = 'month' | 'week' | 'day' | 'list';
const TYPES = { '': 'ทุกประเภท', task: 'งานที่ต้องส่ง', event: 'สอบ แผน และนัดหมาย' } as const;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** FullCalendar ทำงานในโหมด UTC โดยป้อนเวลาท้องถิ่นของผู้ใช้เข้าไปตรง ๆ จึงไม่ขึ้นกับเขตเวลาของเครื่อง */
export function Calendar() {
  const { data, now, today, put, toast, openForm } = useApp();
  const openItem = useOpenItem();
  const tz = data.profile.timezone;
  const ref = useRef<FullCalendar>(null);
  const [narrow, setNarrow] = useState(false);
  const [view, setView] = useState<View>('month');
  const [selected, setSelected] = useState(today);
  const [range, setRange] = useState({ start: addDays(today, -45), end: addDays(today, 45), title: '' });
  const [course, setCourse] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [type, setType] = useState<keyof typeof TYPES>('');

  useEffect(() => {
    const query = matchMedia('(max-width: 639px)');
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const fcView = view === 'month' ? 'dayGridMonth' : view === 'list' ? 'listMonth' : view === 'day' ? 'timeGridDay' : narrow ? 'threeDays' : 'timeGridWeek';
  useEffect(() => {
    // FullCalendar เรียก flushSync ภายใน จึงต้องออกจากรอบเรนเดอร์ก่อน
    queueMicrotask(() => ref.current?.getApi().changeView(fcView, selected));
    // เปลี่ยนมุมมองเท่านั้น ไม่เลื่อนตามวันที่เลือกทุกครั้ง
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fcView]);

  const items = useMemo(
    // คาบเรียนอยู่ในหน้าตารางเรียนแล้ว ปฏิทินจึงแสดงเฉพาะสิ่งที่ต้องทำ
    () => calendarItems(data, now, range.start, range.end).filter((i) => i.type !== 'class' &&
      (!course || i.courseId === course) && (!type || (i.type === 'task') === (type === 'task')) &&
      (!status || i.status === status) && (!priority || i.priority === priority)),
    [data, now, range, course, type, status, priority],
  );
  const finished = useMemo(() => new Set(data.tasks.filter(isFinished).map((t) => t.id)), [data.tasks]);
  const onDay = (d: string) => items.filter((i) => i.start.slice(0, 10) <= d && i.end.slice(0, 10) >= d);

  const events = useMemo(() => items.map((i) => ({
    id: i.id, title: i.title, start: i.type === 'task' ? i.start.slice(0, 10) : i.start, end: i.type === 'task' ? undefined : i.end,
    allDay: i.type === 'task', editable: true, durationEditable: false, extendedProps: { item: i },
  })), [items]);

  function go(move: 'prev' | 'next' | 'today') {
    ref.current?.getApi()[move]();
    if (move === 'today') setSelected(today);
  }

  /** ย้ายทั้งวันโดยคงเวลาเดิม แล้วให้เลิกทำได้ */
  function moveDays(item: CalendarItem, days: number) {
    const shift = (instant: string) => {
      const local = toLocal(instant, tz);
      return toUtc(`${addDays(local, days)}${local.slice(10)}`, tz);
    };
    if (item.type === 'task') {
      const task = data.tasks.find((t) => t.id === item.ref)!;
      put('tasks', { ...task, due_at: shift(task.due_at) });
      toast(`ย้าย “${item.title}” ไป ${shortDate(addDays(item.start, days))}`, () => put('tasks', task));
    } else {
      const event = data.events.find((e) => e.id === item.ref)!;
      put('events', { ...event, starts_at: shift(event.starts_at), ends_at: shift(event.ends_at) });
      toast(`ย้าย “${item.title}” ไป ${shortDate(addDays(item.start, days))}`, () => put('events', event));
    }
  }

  function onDrop({ event, oldEvent, revert }: EventDropArg) {
    const item = event.extendedProps.item as CalendarItem;
    const sameTime = event.allDay || (event.start!.getUTCHours() === oldEvent.start!.getUTCHours() && event.start!.getUTCMinutes() === oldEvent.start!.getUTCMinutes());
    if (event.allDay !== oldEvent.allDay) return revert();
    if (sameTime) return moveDays(item, Math.round((event.start!.getTime() - oldEvent.start!.getTime()) / 86_400_000));
    // ลากในมุมมองสัปดาห์: เปลี่ยนทั้งวันและเวลา
    const before = data.events.find((e) => e.id === item.ref)!;
    const local = (d: Date) => toUtc(d.toISOString().slice(0, 16), tz);
    put('events', { ...before, starts_at: local(event.start!), ends_at: local(event.end!) });
    toast(`ย้าย “${item.title}” ไป ${shortDate(iso(event.start!))} ${event.start!.toISOString().slice(11, 16)}`, () => put('events', before));
  }

  const dayItems = onDay(selected);
  const title = range.title || `${MONTHS[Number(today.slice(5, 7)) - 1]} ${Number(today.slice(0, 4)) + 543}`;

  return (
    <>
      <h1 className="sr-only">ปฏิทิน</h1>
      <div className="sf-caltool" data-tour="page">
        <div className="sf-caltool-nav max-sm:w-full">
          <IconButton icon="chevron-left" label="ก่อนหน้า" className="max-sm:-ml-2" onClick={() => go('prev')} />
          <h2 className="sf-caltool-title max-sm:flex-1" aria-live="polite">{title}</h2>
          <IconButton icon="chevron-right" label="ถัดไป" onClick={() => go('next')} />
          <Button variant="secondary" size="sm" onClick={() => go('today')}>วันนี้</Button>
        </div>
        <div className="flex flex-row-reverse items-center gap-2 max-sm:w-full max-sm:justify-between">
          <Filters count={[type, course, status, priority].filter(Boolean).length} onClear={() => { setType(''); setCourse(''); setStatus(''); setPriority(''); }}>
            <Field label="ประเภท"><Select value={type} onChange={(e) => setType(e.target.value as keyof typeof TYPES)}
              options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} /></Field>
            <Field label="รายวิชา"><Select value={course} onChange={(e) => setCourse(e.target.value)}
              options={[{ value: '', label: 'ทุกวิชา' }, ...data.courses.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
            <Field label="สถานะงาน"><Select value={status} onChange={(e) => setStatus(e.target.value)}
              options={[{ value: '', label: 'ทุกสถานะ' }, ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))]} /></Field>
            <Field label="ความสำคัญ"><Select value={priority} onChange={(e) => setPriority(e.target.value)}
              options={[{ value: '', label: 'ทุกความสำคัญ' }, ...Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }))]} /></Field>
          </Filters>
          <SegmentedControl label="มุมมองปฏิทิน" value={view} onChange={setView}
            options={[{ value: 'month', label: 'เดือน' }, { value: 'week', label: narrow ? '3 วัน' : 'สัปดาห์' }, { value: 'day', label: 'วัน' }, { value: 'list', label: 'รายการ' }]} />
        </div>
      </div>

      <div className={view === 'month' ? 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]' : ''}>
        <div className="sf-fc min-w-0">
          <FullCalendar
            ref={ref} plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]} initialView="dayGridMonth" initialDate={today}
            timeZone="UTC" now={toLocal(now, tz)} firstDay={1} headerToolbar={false} height="auto" events={events} dayMaxEvents={3} fixedWeekCount={false}
            views={{
              threeDays: { type: 'timeGrid', duration: { days: 3 } },
              timeGrid: { slotMinTime: '07:00', slotMaxTime: '23:00', nowIndicator: true, slotEventOverlap: false, expandRows: true },
            }}
            slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }} eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
            allDayText="ส่งงาน" moreLinkContent={(a) => `อีก ${a.num} รายการ`} moreLinkClick={(a) => { setSelected(iso(a.date)); return 'none'; }} noEventsContent="ไม่มีรายการในเดือนนี้"
            dayHeaderContent={(a) => {
              const d = iso(a.date);
              if (a.view.type === 'dayGridMonth') return DAYS_SHORT[(a.dow + 6) % 7];
              if (a.view.type === 'listMonth') return <span className="block text-left">วัน{DAYS[weekday(d)]} {shortDate(d)}</span>;
              return `${DAYS_SHORT[weekday(d)]} ${Number(d.slice(8))}`;
            }}
            navLinks={view === 'month'} navLinkDayClick={(d) => setSelected(iso(d))} navLinkHint={(_s, d) => `ดูรายการวันที่ ${longDate(iso(d))}`}
            dayCellClassNames={(a) => (iso(a.date) === selected && view === 'month' ? ['is-selected'] : [])}
            dayCellContent={(a) => a.view.type !== 'dayGridMonth' ? null : (
              <span className="grid justify-items-center gap-1">
                <span className="sf-mnum">{a.date.getUTCDate()}</span>
                <span className="sf-mdots h-[5px]" aria-hidden>
                  {onDay(iso(a.date)).slice(0, 3).map((i) => <i key={i.id} style={{ background: i.overdue ? 'var(--danger)' : i.color }} />)}
                </span>
              </span>
            )}
            eventContent={(a: EventContentArg) => {
              const i = a.event.extendedProps.item as CalendarItem;
              return (
                <div className="sf-ev" title={i.title} data-done={finished.has(i.ref) || undefined} style={{ '--c': i.overdue ? 'var(--danger)' : i.color } as CSSProperties}>
                  <Icon name={i.overdue ? 'alert' : ITEM_TYPE[i.type].icon} label={i.overdue ? 'เลยกำหนด' : ITEM_TYPE[i.type].label} /><span>{i.title}</span>
                </div>
              );
            }}
            dateClick={(a) => {
              const d = a.dateStr.slice(0, 10);
              if (view === 'month') setSelected(d);
              else openForm({ kind: 'add', date: d });
            }}
            eventClick={(a) => openItem(a.event.extendedProps.item as CalendarItem)} eventDrop={onDrop}
            datesSet={({ view: v, start, end }) => {
              const a = iso(v.currentStart), z = addDays(iso(v.currentEnd), -1);
              const name = v.type.startsWith('timeGrid') || v.type === 'threeDays'
                ? a === z ? `วัน${DAYS[weekday(a)]} ${shortDate(a)}` : `${a.slice(0, 7) === z.slice(0, 7) ? Number(a.slice(8)) : shortDate(a)}–${shortDate(z)}`
                : `${MONTHS[Number(a.slice(5, 7)) - 1]} ${Number(a.slice(0, 4)) + 543}`;
              setRange({ start: iso(start), end: iso(end), title: name });
            }}
          />
        </div>
        {view === 'month' && (
          <section aria-label="รายการของวันที่เลือก" className="xl:sticky xl:top-20 xl:rounded-[14px] xl:border xl:border-line xl:p-4">
            <div className="sf-month-side-head">
              <h2 className="text-[17px] leading-6 font-semibold" aria-live="polite">{selected === today ? 'วันนี้' : `วัน${DAYS[weekday(selected)]}`} {shortDate(selected)}</h2>
              <Button size="sm" variant="secondary" icon="plus" onClick={() => openForm({ kind: 'add', date: selected })}>เพิ่ม</Button>
            </div>
            {dayItems.length ? <Agenda items={dayItems} onSelect={openItem} />
              : <EmptyState art="done" compact title="ยังว่างอยู่">ไม่มีงานส่ง สอบ หรือนัดหมายในวันนี้</EmptyState>}
          </section>
        )}
      </div>
    </>
  );
}
