'use client';

import { useState } from 'react';
import { TaskItem } from '@/components/task-item';
import { nextUp } from '@/lib/study';
import type { AppData } from '@/types';

/** รายการงานตัวอย่างบนหน้าแรก ติ๊กได้จริงแต่ไม่บันทึก */
export function PriorityDemo({ data }: { data: AppData }) {
  const [tasks, setTasks] = useState(() => nextUp(data.tasks, data.now).slice(0, 4).map((t) => ({ ...t, subtasks: [] })));
  return (
    <div className="sf-tasklist">
      {tasks.map((t) => (
        <TaskItem key={t.id} task={t} course={data.courses.find((c) => c.id === t.course_id)} now={data.now} tz={data.profile.timezone}
          onToggle={() => setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, status: x.status === 'done' ? 'todo' : 'done' } : x)))} />
      ))}
    </div>
  );
}
