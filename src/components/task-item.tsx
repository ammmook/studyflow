'use client';

import type { CSSProperties } from 'react';
import { Badge } from '@/components/ui/feedback';
import { CheckBox } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { relativeDue } from '@/lib/date';
import { courseColor, displayStatus, isFinished, PRIORITY_LABEL, STATUS_LABEL } from '@/lib/study';
import type { Course, Task } from '@/types';

/** ป้ายสถานะแสดงเฉพาะที่ต้องรีบ ส่วนความสำคัญเป็นขีด 1–4 ขีด */
export function TaskItem({ task, course, now, tz, onToggle, onOpen }: {
  task: Task; course?: Course; now: string; tz: string; onToggle: () => void; onOpen?: () => void;
}) {
  const status = displayStatus(task, now);
  const finished = isFinished(task);
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <article className="sf-task" data-status={finished ? 'done' : status} style={{ '--c': courseColor(course) } as CSSProperties}>
      <label className="sf-check"><CheckBox checked={finished} onChange={onToggle} aria-label={`ทำเครื่องหมายว่า ${task.title} เสร็จแล้ว`} /></label>
      <div className="sf-task-main">
        <h3 className="sf-task-title">
          {task.pinned && <Icon name="pin" label="ปักหมุด" />}
          {onOpen ? <button type="button" className="sf-task-open" onClick={onOpen}><span className="sf-strike">{task.title}</span></button>
            : <span className="sf-strike">{task.title}</span>}
        </h3>
        <div className="sf-task-meta">
          <span className="sf-task-due"><Icon name="clock" />{relativeDue(task.due_at, now, tz)}</span>
          {course && <span>{course.name}</span>}
          {task.subtasks.length > 0 && <span className="inline-flex items-center gap-1" title="งานย่อย"><Icon name="tasks" label="งานย่อย" size={14} /><span className="font-mono">{done}/{task.subtasks.length}</span></span>}
        </div>
      </div>
      <div className="sf-task-side">
        {!finished && (
          <span className="sf-prio" data-level={task.priority} title={`ความสำคัญ${PRIORITY_LABEL[task.priority]}`}>
            <span className="sf-prio-bars" aria-hidden><i /><i /><i />{task.priority === 'urgent' && <i />}</span><span className="sf-sr">ความสำคัญ{PRIORITY_LABEL[task.priority]}</span>
          </span>
        )}
        {status === 'overdue' && <Badge tone="danger" icon="alert">{STATUS_LABEL.overdue}</Badge>}
        {status === 'soon' && <Badge tone="warning" icon="clock">{STATUS_LABEL.soon}</Badge>}
      </div>
    </article>
  );
}
