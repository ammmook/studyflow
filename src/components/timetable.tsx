'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Banner } from '@/components/ui/feedback';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { DAYS, DAYS_SHORT, toMinutes } from '@/lib/date';
import { courseColor, overlaps } from '@/lib/study';
import type { ClassSlot, Course } from '@/types';

const STEP = 5; // ความละเอียดของกริดเป็นนาที
const PER_HOUR = 60 / STEP;

/** แยกคาบที่ชนกันในวันเดียวออกเป็นแถวย่อย */
function layout(slots: ClassSlot[]) {
  const laneEnds: number[] = [];
  const items = [...slots].sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((slot) => {
    let lane = laneEnds.findIndex((end) => end <= toMinutes(slot.starts_at));
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = toMinutes(slot.ends_at);
    return { slot, lane, clash: slots.some((s) => s !== slot && overlaps(s, slot)) };
  });
  return { items, lanes: Math.max(1, laneEnds.length) };
}

/** ตารางเรียน วัน × ชั่วโมง ย่อให้พอดีจอทุกขนาด */
export function Timetable({ slots, courses, today, time, onSelect }: {
  slots: ClassSlot[]; courses: Course[]; today: number; time: string; onSelect?: (slot: ClassSlot) => void;
}) {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const first = Math.min(8, ...slots.map((s) => Math.floor(toMinutes(s.starts_at) / 60)));
  const last = Math.max(17, ...slots.map((s) => Math.ceil(toMinutes(s.ends_at) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const column = (t: string) => Math.round((toMinutes(t) - first * 60) / STEP) + 2;
  const now = toMinutes(time);
  const dayCount = slots.some((s) => s.day > 4) || today > 4 ? 7 : 5;
  const days = Array.from({ length: dayCount }, (_, day) => layout(slots.filter((s) => s.day === day)));
  const hasClash = days.some((d) => d.items.some((i) => i.clash));

  const cells: ReactNode[] = [];
  let row = 2;
  days.forEach(({ items, lanes }, day) => {
    const rows = `${row} / span ${lanes}`;
    const flags = { 'data-wknd': day > 4 || undefined, 'data-today': day === today || undefined };
    cells.push(
      <div key={`d${day}`} className="sf-tg-day" {...flags} data-empty={items.length === 0 || undefined} style={{ gridRow: rows, gridColumn: 1 }}>
        <span className="sf-tg-long">{DAYS[day]}</span><span className="sf-tg-short" aria-hidden>{DAYS_SHORT[day]}</span>
      </div>,
      ...hours.map((h, i) => (
        <div key={`c${day}-${h}`} className="sf-tg-cell" {...flags} aria-hidden style={{ gridRow: rows, gridColumn: `${i * PER_HOUR + 2} / span ${PER_HOUR}` }} />
      )),
    );
    for (const { slot, lane, clash } of items) {
      const course = byId.get(slot.course_id);
      const start = slot.starts_at.slice(0, 5), end = slot.ends_at.slice(0, 5);
      const live = day === today && toMinutes(start) <= now && now < toMinutes(end);
      const place = slot.mode === 'online' ? 'ออนไลน์' : slot.room;
      const Tag = onSelect ? 'button' : 'div';
      cells.push(
        <Tag
          key={slot.id} className={cn('sf-tg-slot sf-enter', !onSelect && 'cursor-default')} data-conflict={clash || undefined} data-now={live || undefined}
          style={{ gridRow: row + lane, gridColumn: `${column(start)} / ${column(end)}`, '--c': courseColor(course), '--i': day * 2 } as CSSProperties}
          {...(onSelect && {
            type: 'button' as const, onClick: () => onSelect(slot),
            'aria-label': `${DAYS[day]} ${start}–${end} ${course?.name} ${place}${clash ? ' เวลาชนกับวิชาอื่น' : ''}`,
          })}
        >
          <span className="sf-tg-name">{course?.name}</span>
          {place && <span className="sf-tg-place"><Icon name={slot.mode === 'online' ? 'video' : 'map'} size={12} />{place}</span>}
          <span className="sf-tg-time">{start}–{end}</span>
          {(clash || live) && <span className="sf-tg-flag" data-kind={clash ? 'clash' : 'now'}>{clash ? 'ชน' : 'กำลังเรียน'}</span>}
        </Tag>,
      );
    }
    if (day === today && now >= first * 60 && now < last * 60) {
      cells.push(
        <div key="now" className="sf-tg-nowwrap" aria-hidden style={{ gridRow: rows, gridColumn: `2 / span ${hours.length * PER_HOUR}` }}>
          <i className="sf-tg-now" style={{ left: `${((now - first * 60) / (hours.length * 60)) * 100}%` }} />
        </div>,
      );
    }
    row += lanes;
  });

  return (
    <div className="sf-tg">
      {hasClash && <Banner tone="danger" title="เวลาเรียนชนกัน">คาบที่มีป้าย “ชน” อยู่ในช่วงเวลาเดียวกัน กดที่คาบเพื่อแก้ไขเวลา</Banner>}
      <div className="sf-tg-scroll">
        <div className="sf-tg-grid" style={{ gridTemplateColumns: `var(--tg-day) repeat(${hours.length * PER_HOUR}, minmax(0, 1fr))`, minWidth: 0 }}>
          <div className="sf-tg-corner" style={{ gridRow: 1, gridColumn: 1 }}>วัน / เวลา</div>
          {hours.map((h, i) => (
            <div key={h} className="sf-tg-hour" style={{ gridRow: 1, gridColumn: `${i * PER_HOUR + 2} / span ${PER_HOUR}` }}>
              <span className="sf-tg-long">{h}.00–{h + 1}.00</span><span className="sf-tg-short" aria-hidden>{h}</span>
            </div>
          ))}
          {cells}
        </div>
      </div>
    </div>
  );
}
