import type { CSSProperties } from 'react';
import { Badge, type Tone } from '@/components/ui/feedback';
import type { IconName } from '@/components/ui/icon';
import { CATEGORY_LABEL, type CalendarItem } from '@/lib/study';

export const ITEM_TYPE: Record<CalendarItem['type'], { label: string; icon: IconName; tone: Tone | null }> = {
  class: { label: 'เรียน', icon: 'book', tone: null },
  task: { label: 'ส่งงาน', icon: 'tasks', tone: 'info' },
  exam: { label: CATEGORY_LABEL.exam, icon: 'exam', tone: 'warning' },
  study: { label: CATEGORY_LABEL.study, icon: 'book', tone: null },
  meeting: { label: CATEGORY_LABEL.meeting, icon: 'user', tone: null },
  activity: { label: CATEGORY_LABEL.activity, icon: 'calendar', tone: null },
  personal: { label: CATEGORY_LABEL.personal, icon: 'calendar', tone: null },
};

/** รายการของหนึ่งวัน เรียงตามเวลา */
export function Agenda({ items, onSelect }: { items: CalendarItem[]; onSelect: (item: CalendarItem) => void }) {
  return (
    <ul className="sf-agenda">
      {items.map((i) => {
        const type = ITEM_TYPE[i.type];
        return (
          <li key={i.id}>
            <button type="button" onClick={() => onSelect(i)} data-overdue={i.overdue || undefined} style={{ '--c': i.color } as CSSProperties}
              className="sf-agenda-item w-full text-left hover:border-line-strong">
              <span className="sf-agenda-time">
                <time>{i.start.slice(11)}</time>
                {i.end !== i.start && i.end.slice(0, 10) === i.start.slice(0, 10) && <time className="sf-agenda-end">{i.end.slice(11)}</time>}
              </span>
              <span className="sf-agenda-body">
                <span className="sf-agenda-title">{i.title}</span>
                <span className="sf-agenda-meta">
                  <Badge tone={i.overdue ? 'danger' : type.tone} icon={i.overdue ? 'alert' : type.icon}>{i.overdue ? 'เลยกำหนด' : type.label}</Badge>
                  {i.place}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
