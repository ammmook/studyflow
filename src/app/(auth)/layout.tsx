import type { ReactNode } from 'react';
import { PublicShell } from '@/components/public-shell';
import { Scene } from '@/components/ui/illustration';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <PublicShell>
      <div className="mx-auto grid max-w-[1120px] items-center gap-14 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-2">
        <Scene name="desk" className="hidden w-full rounded-3xl lg:block" />
        <div className="mx-auto w-full max-w-[420px]">{children}</div>
      </div>
    </PublicShell>
  );
}
