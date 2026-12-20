'use client';

import type { CSSProperties } from 'react';
import { Badge, ProgressBar, type Tone } from '@/components/ui/feedback';
import { CheckBox } from '@/components/ui/form';
import { Icon, type IconName } from '@/components/ui/icon';
import { relativeDue } from '@/lib/date';
import { courseColor, displayStatus, isFinished, PRIORITY_LABEL, STATUS_LABEL } from '@/lib/study';
import type { Course, DisplayStatus, Task } from '@/types';

const STATUS: Record<DisplayStatus, { tone: Tone | null; icon: IconName }> = {
  todo: { tone: null, icon: 'clock' }, doing: { tone: 'info', icon: 'wave' }, review: { tone: 'info', icon: 'search' },
  submitted: { tone: 'success', icon: 'check' }, done: { tone: 'success', icon: 'check-circle' },
  overdue: { tone: 'danger', icon: 'alert' }, soon: { tone: 'warning', icon: 'clock' },
};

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
        </div>
      </div>
      <div className="sf-task-side">
        {!finished && (
          <span className="sf-prio" data-level={task.priority}>
            <span className="sf-prio-bars" aria-hidden><i /><i /><i /></span><span className="sf-sr">ความสำคัญ</span>{PRIORITY_LABEL[task.priority]}
          </span>
        )}
        <Badge tone={STATUS[status].tone} icon={STATUS[status].icon}>{STATUS_LABEL[status]}</Badge>
      </div>
      {task.subtasks.length > 0 && !finished && (
        <div className="sf-task-prog">
          <ProgressBar value={Math.round((done / task.subtasks.length) * 100)} label={`งานย่อย ${done}/${task.subtasks.length}`} color={courseColor(course)} />
        </div>
      )}
    </article>
  );
}
