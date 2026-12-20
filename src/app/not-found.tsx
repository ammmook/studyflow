import Link from 'next/link';
import { PublicShell } from '@/components/public-shell';
import { EmptyState } from '@/components/ui/feedback';

export default function NotFound() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState art="search" title="ไม่พบหน้านี้" action={<Link href="/" className="sf-btn sf-btn-primary">กลับหน้าแรก</Link>}>ลิงก์อาจพิมพ์ผิดหรือหน้าถูกย้ายไปแล้ว</EmptyState>
      </div>
    </PublicShell>
  );
}
