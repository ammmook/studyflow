'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useApp } from '@/components/app-provider';
import { cellAt, type Ghost, type TimetableEdit } from '@/components/timetable';
import { DAYS, toMinutes } from '@/lib/date';
import { courseColor, overlaps } from '@/lib/study';
import { newId } from '@/lib/utils';
import type { ClassSlot, Course } from '@/types';

const SNAP = 30; // นาที
const DEFAULT = 90; // คาบใหม่ยาว 1.5 ชั่วโมง
const MOVE_PX = 5; // ขยับเกินนี้ถึงนับว่าเป็นการลาก ไม่ใช่การกด

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

type Drag = { kind: 'new' | 'move' | 'resize'; course: Course; slot?: ClassSlot };
type Float = { x: number; y: number; name: string; color: string };

/** ลากวิชาลงตาราง ย้าย ปรับความยาว (เมาส์) หรือแตะเลือกวิชาแล้วแตะช่อง (ทุกอุปกรณ์) */
export function useSlotDnd() {
  const { data, put, remove, toast } = useApp();
  const [armed, setArmed] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [float, setFloat] = useState<Float | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const endedAt = useRef(0);
  const dragging = useRef(false);
  const stop = useRef<() => void>(() => {});
  const dataRef = useRef(data);
  dataRef.current = data;

  const clashes = (day: number, start: number, end: number, self?: string) =>
    dataRef.current.slots.some((s) => s.id !== self && overlaps(s, { day, starts_at: hhmm(start), ends_at: hhmm(end) }));

  /** ตำแหน่งเมาส์ → เงาที่จะวาง (null ถ้าอยู่นอกตาราง) */
  const aim = useCallback((d: Drag, x: number, y: number, grab: number): Ghost | null => {
    const at = cellAt(x, y);
    if (!at) return null;
    const snap = (m: number) => Math.floor(m / SNAP) * SNAP;
    const dur = d.slot ? toMinutes(d.slot.ends_at) - toMinutes(d.slot.starts_at) : DEFAULT;
    let day = at.day, start: number, end: number;
    if (d.kind === 'resize') {
      day = d.slot!.day; start = toMinutes(d.slot!.starts_at);
      end = Math.min(at.max, Math.max(start + SNAP, Math.round(at.minutes / SNAP) * SNAP));
    } else {
      start = Math.max(at.min, snap(at.minutes - grab));
      end = Math.min(at.max, start + dur);
      if (end - start < dur && d.kind === 'move') start = Math.max(at.min, end - dur); // ชนขอบขวา ถอยกลับให้ยาวเท่าเดิม
    }
    return { day, start, end, ok: end - start >= SNAP && !clashes(day, start, end, d.slot?.id), color: courseColor(d.course) };
  }, []);

  const place = (d: Drag, g: Ghost) => {
    const row: ClassSlot = d.slot
      ? { ...d.slot, day: g.day, starts_at: hhmm(g.start), ends_at: hhmm(g.end) }
      : { id: newId(), course_id: d.course.id, day: g.day, starts_at: hhmm(g.start), ends_at: hhmm(g.end), mode: 'onsite', room: '', link: '' };
    const text = `${d.course.name} วัน${DAYS[g.day]} ${row.starts_at}–${row.ends_at}`;
    put('slots', row);
    toast(d.slot ? `ย้ายคาบแล้ว: ${text}` : `เพิ่มคาบแล้ว: ${text}`, () => (d.slot ? put('slots', d.slot) : remove('slots', row.id)));
  };

  /** เริ่มติดตามเมาส์ ถ้าขยับน้อยกว่า MOVE_PX ถือว่าเป็นแค่การกด (ปล่อยให้ onClick จัดการ) */
  const begin = (e: PointerEvent, d: Drag) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    stop.current();
    const ox = e.clientX, oy = e.clientY;
    const start0 = d.slot ? cellAt(ox, oy) : null;
    const grab = d.slot && start0 ? start0.minutes - toMinutes(d.slot.starts_at) : 0;
    let active = false, last: Ghost | null = null;

    const move = (ev: globalThis.PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - ox, ev.clientY - oy) < MOVE_PX) return;
      if (!active) { active = true; dragging.current = true; document.body.style.userSelect = 'none'; document.body.style.cursor = 'grabbing'; if (d.slot) setDragId(d.slot.id); }
      if (d.kind === 'new') setFloat({ x: ev.clientX, y: ev.clientY, name: d.course.name, color: courseColor(d.course) });
      last = aim(d, ev.clientX, ev.clientY, grab);
      setGhost(last);
    };
    const end = (commit: boolean) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel); window.removeEventListener('keydown', key);
      document.body.style.userSelect = ''; document.body.style.cursor = '';
      dragging.current = false;
      if (active) { endedAt.current = performance.now(); if (commit && last?.ok) place(d, last); }
      setGhost(null); setFloat(null); setDragId(null); stop.current = () => {};
    };
    const up = () => end(true), cancel = () => end(false), key = (ev: KeyboardEvent) => ev.key === 'Escape' && end(false);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel); window.addEventListener('keydown', key);
    stop.current = () => end(false);
  };

  useEffect(() => () => stop.current(), []);
  const course = data.courses.find((c) => c.id === armed) ?? null;
  const justDragged = () => performance.now() - endedAt.current < 150;

  const edit: TimetableEdit = {
    ghost, dragId, armed: !!course,
    onSlotDown: (e, slot, kind) => {
      const c = data.courses.find((x) => x.id === slot.course_id);
      if (c) begin(e, { kind, course: c, slot });
    },
    onHover: (x, y) => course && setGhost(aim({ kind: 'new', course }, x, y, 0)),
    onLeave: () => !dragging.current && setGhost(null),
    onCell: (x, y) => {
      if (!course) return;
      const g = aim({ kind: 'new', course }, x, y, 0);
      if (g?.ok) place({ kind: 'new', course }, g);
      else toast('ช่วงเวลานี้ชนกับคาบอื่นหรือสั้นเกินไป ลองช่องอื่น');
    },
  };

  return {
    edit, float, armed, justDragged,
    /** กดชิปวิชา: เลือกหรือยกเลิกเลือกเพื่อแตะวางทีหลัง */
    toggle: (id: string) => !justDragged() && setArmed((a) => (a === id ? null : id)),
    /** ลากชิปวิชาด้วยเมาส์ */
    chipDown: (e: PointerEvent, c: Course) => begin(e, { kind: 'new', course: c }),
    reset: () => { stop.current(); setArmed(null); setGhost(null); },
  };
}
