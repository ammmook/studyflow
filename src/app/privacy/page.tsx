import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';

export const metadata: Metadata = { title: 'นโยบายความเป็นส่วนตัว' };

const SECTIONS = [
  ['ตอนนี้เว็บเก็บอะไรบ้าง', 'เวอร์ชันนี้เป็นตัวอย่างหน้าเว็บ ยังไม่มีฐานข้อมูล สิ่งที่คุณพิมพ์อยู่ในหน้าต่างเบราว์เซอร์ของคุณเท่านั้น และหายไปเมื่อรีเฟรชหรือปิดหน้า'],
  ['เมื่อเปิดใช้งานจริง', 'ระบบจะเก็บชื่อ อีเมล และข้อมูลการเรียนที่คุณบันทึก เพื่อแสดงแผนและส่งการแจ้งเตือน จะปรับหน้านี้ให้ครบก่อนเปิดให้สมัคร'],
];

export default function Privacy() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-[720px] px-4 py-12 sm:px-6">
        <h1 className="text-[32px] leading-[44px] font-semibold">นโยบายความเป็นส่วนตัว</h1>
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="mt-8"><h2 className="text-[19px] font-semibold">{title}</h2><p className="mt-2 text-ink-muted">{body}</p></section>
        ))}
      </article>
    </PublicShell>
  );
}
