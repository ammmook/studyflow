'use client';

import type { CSSProperties, PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { courseColor } from '@/lib/study';
import type { ClassSlot, Course } from '@/types';

/** ถาดวิชาสำหรับลากไปวางบนตารางเรียน ปิดได้เมื่อจัดเสร็จ */
export function CourseTray({ courses, slots, armed, onDown, onToggle, onClose }: {
  courses: Course[]; slots: ClassSlot[]; armed: string | null;
  onDown: (e: PointerEvent, c: Course) => void; onToggle: (id: string) => void; onClose: () => void;
}) {
  const picked = courses.find((c) => c.id === armed);
  return (
    <section className="sf-tray sf-enter" aria-label="วิชาของฉัน">
      <div className="sf-tray-head">
        <p className="sf-tray-hint" aria-live="polite">
          {picked ? <>เลือก <b>{picked.name}</b> แล้ว แตะช่องเวลาในตารางเพื่อวาง (แตะวิชาเดิมอีกครั้งเพื่อยกเลิก)</>
            : 'ลากวิชาไปวางในตาราง หรือแตะวิชาแล้วแตะช่องเวลา'}
        </p>
        <Button size="sm" variant="secondary" icon="check" onClick={onClose}>เสร็จแล้ว</Button>
      </div>
      <ul className="sf-tray-list">
        {courses.map((c) => {
          const n = slots.filter((s) => s.course_id === c.id).length;
          return (
            <li key={c.id}>
              <button type="button" className="sf-chip" aria-pressed={armed === c.id} style={{ '--c': courseColor(c) } as CSSProperties}
                onPointerDown={(e) => onDown(e, c)} onClick={() => onToggle(c.id)}>
                <span className="sf-chip-name">{c.name}</span>
                <span className="sf-chip-meta"><span>{c.code}</span><span data-empty={!n || undefined}>{n ? `${n} คาบ` : 'ยังไม่ได้ลง'}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
