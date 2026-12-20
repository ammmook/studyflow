import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';

export const metadata: Metadata = { title: 'เงื่อนไขการใช้งาน' };

const SECTIONS = [
  ['สถานะของบริการ', 'StudyFlow เวอร์ชันนี้เป็นตัวอย่างหน้าเว็บ ยังไม่เปิดรับสมัครจริง ข้อมูลที่พิมพ์จะหายไปเมื่อรีเฟรชหรือปิดหน้า'],
  ['การใช้งานของคุณ', 'ใช้เพื่อวางแผนการเรียนส่วนตัว อย่าใส่รหัสผ่านจริงหรือข้อมูลอ่อนไหวในเวอร์ชันตัวอย่าง และอย่ารบกวนการทำงานของระบบ'],
  ['ความถูกต้องของกำหนดส่ง', 'การแจ้งเตือนช่วยเตือนความจำเท่านั้น ให้ยึดวันส่งงานและวันสอบตามประกาศของมหาวิทยาลัยหรืออาจารย์ผู้สอน'],
  ['การเปลี่ยนแปลง', 'ก่อนเปิดใช้งานจริงจะปรับเงื่อนไขนี้ให้ครบ และแจ้งให้ทราบก่อนสมัครสมาชิก'],
];

export default function Terms() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-[720px] px-4 py-12 sm:px-6">
        <h1 className="text-[32px] leading-[44px] font-semibold">เงื่อนไขการใช้งาน</h1>
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="mt-8"><h2 className="text-[19px] font-semibold">{title}</h2><p className="mt-2 text-ink-muted">{body}</p></section>
        ))}
      </article>
    </PublicShell>
  );
}
