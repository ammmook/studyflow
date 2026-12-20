import Link from 'next/link';
import type { ReactNode } from 'react';
import { createUserClient, supabaseReady } from '@/lib/supabase/server';
import { Logo } from './logo';

/** ล็อกอินอยู่แล้วให้แสดงชื่อและรูปของผู้ใช้ที่มุมขวา ไม่ใช่ปุ่มเข้าสู่ระบบ ไม่ว่าจะเปิดหน้าสาธารณะหน้าไหน */
async function HeaderAccount() {
  if (supabaseReady) {
    const db = await createUserClient();
    const { data: auth } = await db.auth.getUser();
    if (auth.user) {
      const { data: p } = await db.from('studyflow_profiles').select('full_name, avatar').eq('id', auth.user.id).maybeSingle();
      const name = p?.full_name?.trim() || auth.user.email?.split('@')[0] || 'บัญชีของฉัน';
      return (
        <Link href="/dashboard" className="sf-btn sf-btn-ghost gap-2 max-sm:px-2" aria-label={`${name} ไปที่แดชบอร์ด`}>
          <span className="sf-avatar overflow-hidden">
            {p?.avatar ? <img src={p.avatar} alt="" className="size-full object-cover" /> : name.charAt(0)}
          </span>
          <span className="max-w-[10rem] truncate max-sm:max-w-[6rem]">{name}</span>
        </Link>
      );
    }
  }
  return (
    <>
      <Link href="/login" className="sf-btn sf-btn-ghost max-sm:px-3">เข้าสู่ระบบ</Link>
      <Link href="/signup" className="sf-btn sf-btn-primary max-sm:px-3 max-[359px]:hidden">สมัครสมาชิก</Link>
    </>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-2 px-4 sm:px-6">
          <Logo />
          <nav aria-label="เมนูเว็บไซต์" className="ml-6 hidden gap-6 text-ink-muted md:flex">
            <Link href="/#features" className="hover:text-ink">ฟังก์ชัน</Link>
            <Link href="/#how" className="hover:text-ink">วิธีใช้งาน</Link>
            <Link href="/#faq" className="hover:text-ink">คำถามที่พบบ่อย</Link>
          </nav>
          <div className="ml-auto flex gap-1 sm:gap-2"><HeaderAccount /></div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-ink-muted sm:px-6">
          <span>StudyFlow. Plan. Study. Succeed.</span>
          <nav aria-label="ลิงก์ท้ายหน้า" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/contact" className="hover:text-ink">ติดต่อและแจ้งปัญหา</Link>
            <Link href="/terms" className="hover:text-ink">เงื่อนไขการใช้งาน</Link>
            <Link href="/privacy" className="hover:text-ink">นโยบายความเป็นส่วนตัว</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
