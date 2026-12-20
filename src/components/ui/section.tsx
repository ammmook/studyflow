import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon';

/** หมวดที่พับได้ แตะหัวข้อเพื่อเปิด */
export function Section({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <details className="group rounded-[14px] border border-line bg-surface">
      <summary className="flex min-h-16 list-none items-center gap-3 px-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <Icon name={icon} size={22} className="text-brand" />
        <h2 className="flex-1 font-semibold">{title}</h2>
        <Icon name="chevron-down" size={20} className="text-ink-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-line p-4 sm:p-5">{children}</div>
    </details>
  );
}
