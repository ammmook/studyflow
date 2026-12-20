'use client';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <EmptyState art="error" title="เปิดหน้านี้ไม่สำเร็จ" action={<Button onClick={reset}>ลองใหม่</Button>}>กดลองใหม่ ถ้ายังไม่ได้ให้รีเฟรชหน้า</EmptyState>
    </div>
  );
}
