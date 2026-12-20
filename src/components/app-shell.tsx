'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useApp } from '@/components/app-provider';
import { Logo } from '@/components/logo';
import { Tutorial } from '@/components/tutorial';
import { Icon, type IconName } from '@/components/ui/icon';
import { useSlide } from '@/components/ui/tabs';
import { termLabel } from '@/lib/study';

type NavItem = { href: string; label: string; icon: IconName };
const MAIN: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'home' },
  { href: '/calendar', label: 'ปฏิทิน', icon: 'calendar' },
  { href: '/schedule', label: 'ตารางเรียน', icon: 'clock' },
  { href: '/tasks', label: 'งานที่ต้องส่ง', icon: 'tasks' },
  { href: '/courses', label: 'รายวิชา', icon: 'book' },
];
const MORE: NavItem[] = [
  { href: '/notifications', label: 'การแจ้งเตือน', icon: 'bell' },
  { href: '/settings', label: 'ตั้งค่า', icon: 'settings' },
];
/** null = ปุ่มเพิ่มตรงกลาง */
const MOBILE: (NavItem | null)[] = [
  { href: '/dashboard', label: 'หน้าหลัก', icon: 'home' },
  { href: '/calendar', label: 'ปฏิทิน', icon: 'calendar' },
  null,
  { href: '/tasks', label: 'งาน', icon: 'tasks' },
  { href: '/courses', label: 'วิชา', icon: 'book' },
];

function NavLinks() {
  const path = usePathname();
  const { ref, style } = useSlide<HTMLElement>([...MAIN, ...MORE].findIndex((n) => n.href === path));
  const link = (n: NavItem) => (
    <Link key={n.href} href={n.href} data-slot data-tour={n.href} aria-current={path === n.href ? 'page' : undefined}>
      <Icon name={n.icon} /><span>{n.label}</span>
    </Link>
  );
  return (
    <nav ref={ref} className="sf-nav" aria-label="เมนูหลัก">
      <span className="sf-nav-ind" aria-hidden style={style} />
      {MAIN.map(link)}
      <div className="sf-nav-label">อื่น ๆ</div>
      {MORE.map(link)}
    </nav>
  );
}

function TermButton() {
  const { data, openForm } = useApp();
  return (
    <button type="button" className="sf-term" data-tour="term" aria-haspopup="dialog" onClick={() => openForm({ kind: data.term ? 'terms' : 'term' })}>
      <span className="sf-term-dot" aria-hidden />
      <span>{data.term ? termLabel(data.term) : 'เพิ่มภาคเรียน'}</span>
      <Icon name="chevron-down" className="ml-auto" />
    </button>
  );
}

function BottomNav() {
  const path = usePathname();
  const { openForm } = useApp();
  const index = MOBILE.findIndex((n) => n?.href === path);
  const { ref, style } = useSlide<HTMLElement>(index);
  return (
    <nav ref={ref} className="sf-bnav" aria-label="เมนูลัด">
      <span className="sf-bnav-ind" aria-hidden style={style} />
      {MOBILE.map((n) => n ? (
        <Link key={n.href} href={n.href} data-slot className="sf-bnav-item" aria-current={n.href === path ? 'page' : undefined}>
          <span className="sf-bnav-icon"><Icon name={n.icon} strokeWidth={n.href === path ? 2.2 : 1.8} /></span>
          <span className="sf-bnav-label">{n.label}</span>
        </Link>
      ) : (
        <button key="add" type="button" data-slot className="sf-bnav-add" aria-label="เพิ่มรายการ" onClick={() => openForm({ kind: 'add' })}>
          <span><Icon name="plus" strokeWidth={2.4} /></span>
        </button>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data, guest, notifications, openForm } = useApp();
  const path = usePathname();
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <div className="sf-shell">
      <a href="#main" className="sr-only z-50 rounded-md bg-ink px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2">ข้ามไปยังเนื้อหา</a>
      <div className="sf-shell-grid min-h-dvh">
        <aside className="sf-side"><Logo href="/dashboard" /><TermButton /><NavLinks /></aside>
        <header className="sf-top">
          <Logo href="/dashboard" />
          <div className="sf-top-title" />
          <button type="button" className="sf-btn sf-btn-secondary max-lg:hidden" data-tour="add" onClick={() => openForm({ kind: 'add' })}><Icon name="plus" />เพิ่มรายการ</button>
          <Link href="/schedule" className="sf-iconbtn sf-top-schedule" aria-label="ตารางเรียน"><Icon name="clock" /></Link>
          <Link href="/notifications" className="sf-iconbtn sf-bell" data-tour="bell" aria-label={unread ? `การแจ้งเตือน ${unread} รายการใหม่` : 'การแจ้งเตือน'}>
            <Icon name="bell" />{unread > 0 && <span className="sf-dot">{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <Link href="/settings" className="sf-avatar" aria-label="โปรไฟล์และการตั้งค่า"><Avatar /></Link>
        </header>
        <main id="main" className="sf-main mx-auto w-full max-w-[1240px]">
          {guest && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-line bg-subtle px-4 py-3 text-sm">
              <span>กำลังดูข้อมูลตัวอย่าง เข้าสู่ระบบเพื่อเพิ่มหรือแก้ไข</span>
              <Link href={`/login?next=${encodeURIComponent(path)}`} className="font-medium text-brand underline underline-offset-2">เข้าสู่ระบบ</Link>
            </div>
          )}
          {children}
        </main>
        <div className="sf-bottom"><BottomNav /></div>
        {!guest && <Tutorial />}
      </div>
    </div>
  );
}

export function Avatar() {
  const { profile } = useApp().data;
  return profile.avatar
    ? <img src={profile.avatar} alt="" className="size-full rounded-full object-cover" />
    : <>{profile.full_name.trim().charAt(0) || '?'}</>;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3" data-tour="page">
      <h1 className="text-2xl leading-8 font-semibold">{title}</h1>
      {children}
    </div>
  );
}
