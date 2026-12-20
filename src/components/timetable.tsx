'use client';

import type { CSSProperties, PointerEvent, ReactNode } from 'react';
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

/** เงาบอกตำแหน่งที่จะวาง ระหว่างลากหรือเลือกวิชาไว้ */
export type Ghost = { day: number; start: number; end: number; ok: boolean; color: string };
/** โหมดจัดตารางด้วยการลาก/แตะ ถ้าไม่ส่งมา ตารางเป็นแบบดูอย่างเดียว */
export type TimetableEdit = {
  ghost: Ghost | null; dragId: string | null; armed: boolean;
  onSlotDown: (e: PointerEvent, slot: ClassSlot, kind: 'move' | 'resize') => void;
  onCell: (x: number, y: number) => void; onHover: (x: number, y: number) => void; onLeave: () => void;
};

/** หาช่องตารางใต้ตำแหน่งเมาส์ คืนวันกับนาทีของวัน (ละเอียด 5 นาที) และขอบเขตเวลาของตาราง */
export function cellAt(x: number, y: number) {
  const cell = document.elementsFromPoint(x, y).find((el) => el instanceof HTMLElement && el.dataset.cell) as HTMLElement | undefined;
  if (!cell) return null;
  const r = cell.getBoundingClientRect(), grid = cell.closest<HTMLElement>('[data-end]')!;
  const minutes = Number(cell.dataset.h) * 60 + Math.min(59, Math.floor(((x - r.left) / r.width) * 12) * 5);
  return { day: Number(cell.dataset.day), minutes, min: Number(grid.dataset.start), max: Number(grid.dataset.end) };
}

/** ตารางเรียน วัน × ชั่วโมง ย่อให้พอดีจอทุกขนาด */
export function Timetable({ slots, courses, today, time, onSelect, edit }: {
  slots: ClassSlot[]; courses: Course[]; today: number; time: string; onSelect?: (slot: ClassSlot) => void; edit?: TimetableEdit;
}) {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const first = Math.min(8, ...slots.map((s) => Math.floor(toMinutes(s.starts_at) / 60)));
  const last = Math.max(17, ...slots.map((s) => Math.ceil(toMinutes(s.ends_at) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const col = (m: number) => Math.round((m - first * 60) / STEP) + 2;
  const column = (t: string) => col(toMinutes(t));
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
        <div key={`c${day}-${h}`} className="sf-tg-cell" {...flags} aria-hidden data-cell data-day={day} data-h={h} data-armed={edit?.armed || undefined}
          onClick={edit?.armed ? (e) => edit.onCell(e.clientX, e.clientY) : undefined}
          style={{ gridRow: rows, gridColumn: `${i * PER_HOUR + 2} / span ${PER_HOUR}` }} />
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
          data-drag={edit?.dragId === slot.id || undefined} onPointerDown={edit && ((e: PointerEvent) => edit.onSlotDown(e, slot, 'move'))}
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
          {edit && <span className="sf-tg-grip" aria-hidden onPointerDown={(e) => { e.stopPropagation(); edit.onSlotDown(e, slot, 'resize'); }} />}
        </Tag>,
      );
    }
    const g = edit?.ghost;
    if (g && g.day === day) {
      cells.push(
        <div key="ghost" className="sf-tg-ghost" data-ok={g.ok || undefined} aria-hidden style={{ gridRow: rows, gridColumn: `${col(g.start)} / ${col(g.end)}`, '--c': g.color } as CSSProperties}>
          {String(Math.floor(g.start / 60)).padStart(2, '0')}:{String(g.start % 60).padStart(2, '0')}–{String(Math.floor(g.end / 60)).padStart(2, '0')}:{String(g.end % 60).padStart(2, '0')}
        </div>,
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
        <div className="sf-tg-grid" data-start={first * 60} data-end={last * 60}
          onPointerMove={edit?.armed ? (e) => e.pointerType === 'mouse' && edit.onHover(e.clientX, e.clientY) : undefined} onPointerLeave={edit?.onLeave} style={{ gridTemplateColumns: `var(--tg-day) repeat(${hours.length * PER_HOUR}, minmax(0, 1fr))`, minWidth: 0 }}>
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
