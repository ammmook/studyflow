'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/app-provider';
import { PageHeader } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Icon, type IconName } from '@/components/ui/icon';
import { relativeDue } from '@/lib/date';
import type { Notification } from '@/types';

const KIND_ICON: Record<Notification['kind'], IconName> = { overdue: 'alert', due: 'clock', exam: 'exam', busy: 'calendar' };

export function Notifications() {
  const { data, now, notifications, markRead, openForm } = useApp();
  const unread = notifications.filter((n) => !n.read).map((n) => n.id);
  const router = useRouter();

  function open(n: Notification) {
    markRead([n.id]);
    const task = data.tasks.find((t) => t.id === n.ref);
    const event = data.events.find((e) => e.id === n.ref);
    if (task) openForm({ kind: 'task', item: task });
    else if (event) openForm({ kind: 'event', item: event });
    else router.push('/tasks');
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="การแจ้งเตือน">
        {unread.length > 0 && <Button variant="secondary" onClick={() => markRead(unread)}>อ่านแล้วทั้งหมด</Button>}
      </PageHeader>
      {notifications.length ? (
        <ul className="grid gap-2">
          {notifications.map((n) => (
            <li key={n.id}>
              <button type="button" className="sf-card flex w-full gap-3 text-left hover:border-line-strong"
                onClick={() => open(n)}>
                <Icon name={KIND_ICON[n.kind]} size={20} className={n.kind === 'overdue' ? 'mt-0.5 text-danger' : 'mt-0.5 text-warning'} />
                <span className="grid min-w-0 flex-1">
                  <span className={n.read ? '' : 'font-semibold'}>{n.title}</span>
                  <span className="text-sm text-ink-muted">{n.body}</span>
                  <time className="mt-1 text-[13px] text-ink-subtle" dateTime={n.created_at}>{relativeDue(n.created_at, now, data.profile.timezone)}</time>
                </span>
                {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" role="img" aria-label="ยังไม่ได้อ่าน" />}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState scene="notifications" title="ยังไม่มีการแจ้งเตือน" action={<Link href="/settings" className="sf-btn sf-btn-secondary">ตั้งค่าการเตือน</Link>}>
          เมื่องานใกล้ครบกำหนดหรือเลยกำหนด ข้อความจะมาอยู่ที่นี่
        </EmptyState>
      )}
    </div>
  );
}
