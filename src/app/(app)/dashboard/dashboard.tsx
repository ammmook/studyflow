'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Agenda } from '@/components/agenda';
import { useApp } from '@/components/app-provider';
import type { FormRequest } from '@/components/forms/form-host';
import { TaskItem } from '@/components/task-item';
import { TaskStats } from '@/components/task-stats';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Banner, EmptyState, ProgressBar, type Tone } from '@/components/ui/feedback';
import { Scene } from '@/components/ui/illustration';
import { Icon, type IconName } from '@/components/ui/icon';
import { useOpenItem } from '@/hooks';
import { addDays, DAYS, longDate, relativeDue, startOfWeek, toLocal, weekday } from '@/lib/date';
import { calendarItems, courseColor, displayStatus, isFinished, nextFree, nextUp, taskStats, termProgress } from '@/lib/study';

const NEXT_LIMIT = 5;

export function Dashboard() {
  const { data, now, today, openForm, setTaskStatus } = useApp();
  const openItem = useOpenItem();
  const tz = data.profile.timezone;
  const open = data.tasks.filter((t) => !isFinished(t));
  const count = (s: string) => open.filter((t) => displayStatus(t, now) === s).length;
  const overdue = count('overdue'), soon = count('soon');
  const queue = nextUp(data.tasks, now);
  const todayItems = calendarItems(data, now, today, addDays(today, 1));
  const classCount = todayItems.filter((i) => i.type === 'class').length;

  const nextMonday = addDays(startOfWeek(today), 7);
  const nextWeek = open.filter((t) => {
    const due = toLocal(t.due_at, tz).slice(0, 10);
    return due >= nextMonday && due < addDays(nextMonday, 7);
  }).length;

  const work = [overdue && `งานเลยกำหนด ${overdue} งาน`, soon && `งานใกล้ครบกำหนด ${soon} งาน`].filter(Boolean).join(' และ');
  const summary = `วันนี้${classCount ? `คุณมีเรียน ${classCount} คาบ` : 'ไม่มีเรียน'}${work ? ` มี${work}` : ' และไม่มีงานเร่งด่วน'}`;

  if (!data.courses.length || !data.term) return <Setup />;

  const exam = data.events.filter((e) => e.category === 'exam' && e.starts_at > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const free = nextFree(todayItems, toLocal(now, tz));

  const progress = data.courses
    .map((c) => ({ c, tasks: data.tasks.filter((t) => t.course_id === c.id) }))
    .filter((x) => x.tasks.length);

  return (
    <div className="sf-dash">
      <div className="mb-5 flex items-stretch overflow-hidden rounded-2xl bg-brand-soft">
        <div className="min-w-0 flex-1 self-center p-4 sm:p-6">
          <p className="text-sm text-ink-muted">วัน{DAYS[weekday(today)]}ที่ {longDate(today)}</p>
          <h1 className="sf-dash-greet">สวัสดี {data.profile.full_name}</h1>
          <p className="text-ink-muted">{summary}</p>
        </div>
        <div className="relative w-28 shrink-0 sm:w-64"><Scene name="desk" className="absolute inset-0 size-full object-cover" /></div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="เลยกำหนด" value={overdue} icon="alert" tone={overdue ? 'danger' : undefined} href="/tasks" />
        <Stat label="ใกล้ครบกำหนด" value={soon} icon="clock" tone={soon ? 'warning' : undefined} href="/tasks" />
        <Stat label="ยังไม่เสร็จทั้งหมด" value={open.length} icon="tasks" href="/tasks" />
        <Stat label="ส่งแล้ว" value={data.tasks.length - open.length} icon="check-circle" tone="success" href="/tasks?show=finished" />
      </div>

      <dl className="mb-6 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3">
        <Fact label="สอบครั้งถัดไป">
          {exam ? <button type="button" className="text-left hover:underline" onClick={() => openForm({ kind: 'event', item: exam })}>{exam.title} {relativeDue(exam.starts_at, now, tz)}</button> : 'ยังไม่มีวันสอบ'}
        </Fact>
        <Fact label="เวลาว่างถัดไปวันนี้">{free ? `${free.from}–${free.to}` : 'ไม่มีช่วงว่างก่อน 20:00'}</Fact>
        <Fact label="รายวิชาในภาคเรียนนี้"><Link href="/courses" className="hover:underline">{data.courses.length} วิชา</Link></Fact>
      </dl>

      <div className="sf-dash-grid">
        <div className="grid min-w-0 content-start gap-4">
          <section aria-labelledby="next">
            <div className="sf-card-head">
              <h2 id="next" className="text-[19px] leading-7 font-semibold">ควรทำต่อ</h2>
              <Link href="/tasks" className="font-medium text-brand hover:underline">ดูงานทั้งหมด</Link>
            </div>
            {queue.length ? (
              <div className="sf-tasklist">
                {queue.slice(0, NEXT_LIMIT).map((t) => (
                  <TaskItem key={t.id} task={t} course={data.courses.find((c) => c.id === t.course_id)} now={now} tz={tz}
                    onToggle={() => setTaskStatus(t, 'done')} onOpen={() => openForm({ kind: 'task', item: t })} />
                ))}
              </div>
            ) : (
              <EmptyState art="done" title="ไม่มีงานค้างแล้ว" action={<Button icon="plus" onClick={() => openForm({ kind: 'task' })}>เพิ่มงาน</Button>}>
                เมื่อได้รับงานใหม่ เพิ่มไว้ที่นี่เพื่อให้ระบบช่วยเรียงลำดับ
              </EmptyState>
            )}
          </section>
          {nextWeek > 1 && <Banner icon="calendar">สัปดาห์หน้ามีงานครบกำหนด {nextWeek} งาน ควรเริ่มทำตั้งแต่วันนี้</Banner>}
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <Card title="วันนี้" action={<Link href="/calendar" className="font-medium text-brand hover:underline">เปิดปฏิทิน</Link>}>
            {todayItems.length ? <Agenda items={todayItems} onSelect={openItem} />
              : <p className="text-ink-muted">ไม่มีเรียนหรือนัดหมาย เป็นวันที่เหมาะกับการเคลียร์งานค้าง</p>}
          </Card>
          <Card title="การส่งงาน"><TaskStats stats={taskStats(data.tasks, today, tz)} /></Card>
          <Card title="ความคืบหน้า">
            <div className="grid gap-4">
              <ProgressBar label="เวลาในภาคเรียนนี้ที่ผ่านไป" value={termProgress(data.term, today)} color="var(--ink-subtle)" />
              {progress.map(({ c, tasks }) => (
                <ProgressBar key={c.id} label={c.name} color={courseColor(c)} value={Math.round((tasks.filter(isFinished).length / tasks.length) * 100)} />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div className="bg-surface px-4 py-3"><dt className="text-[13px] text-ink-muted">{label}</dt><dd className="font-medium">{children}</dd></div>;
}

function Stat({ label, value, icon, tone, href }: { label: string; value: number; icon: IconName; tone?: Tone; href: string }) {
  return (
    <Link href={href} className="sf-card sf-stat hover:border-line-strong">
      <span className="sf-stat-top">
        {label}
        <span className="sf-stat-icon max-sm:hidden" style={tone && { background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon name={icon} /></span>
      </span>
      <span className="sf-stat-value" style={tone && tone !== 'success' ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </Link>
  );
}

/** ขั้นตอนแรกสำหรับภาคเรียนที่ยังว่าง */
function Setup() {
  const { data, openForm } = useApp();
  const steps: { label: string; hint: string; done: boolean; form: FormRequest; action: string }[] = [
    { label: 'สร้างภาคเรียน', hint: 'กำหนดวันเปิดและวันปิด เพื่อให้คาบเรียนแสดงถูกช่วง', done: Boolean(data.term), form: { kind: 'term' }, action: 'สร้างภาคเรียน' },
    { label: 'เพิ่มรายวิชา', hint: 'เริ่มจากวิชาเดียวก่อนก็ได้ ที่เหลือเพิ่มทีหลัง', done: data.courses.length > 0, form: { kind: 'course' }, action: 'เพิ่มรายวิชา' },
  ];
  const current = steps.findIndex((s) => !s.done);
  const step = steps[current];
  return (
    <div className="mx-auto grid max-w-xl gap-6 py-6">
      <div className="sf-stepper">
        <div className="sf-stepper-top">ขั้นที่ {current + 1} จาก {steps.length}</div>
        <ol className="sf-steps">
          {steps.map((s, i) => (
            <li key={s.label} data-state={s.done ? 'done' : i === current ? 'current' : 'todo'} aria-current={i === current ? 'step' : undefined}>
              <span className="sf-step-dot">{s.done ? <Icon name="check" size={14} label="เสร็จแล้ว" /> : i + 1}</span><span className="sf-step-label">{s.label}</span>
            </li>
          ))}
        </ol>
      </div>
      <EmptyState art="welcome" title={step.label} action={<Button icon="plus" onClick={() => openForm(step.form)}>{step.action}</Button>}>{step.hint}</EmptyState>
    </div>
  );
}
