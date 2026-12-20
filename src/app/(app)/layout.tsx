import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { AppProvider } from '@/components/app-provider';
import { AppShell } from '@/components/app-shell';
import { sampleData } from '@/lib/sample';

export default async function AppLayout({ children }: { children: ReactNode }) {
  await connection(); // ข้อมูลตัวอย่างอิงวันที่ปัจจุบัน จึงห้ามสร้างค้างไว้ตอน build
  return <AppProvider initial={sampleData()}><AppShell>{children}</AppShell></AppProvider>;
}
