import type { ReactNode } from 'react';
import { AppProvider } from '@/components/app-provider';
import { AppShell } from '@/components/app-shell';
import { getAppData } from '@/lib/data';

export default async function AppLayout({ children }: { children: ReactNode }) {
  return <AppProvider initial={await getAppData()}><AppShell>{children}</AppShell></AppProvider>;
}
