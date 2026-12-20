import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans_Thai } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const thai = IBM_Plex_Sans_Thai({ subsets: ['thai', 'latin'], weight: ['400', '500', '600'], variable: '--font-plex-thai' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-plex-mono' });

export const metadata: Metadata = {
  title: { default: 'StudyFlow วางแผนการเรียนและติดตามงาน', template: '%s | StudyFlow' },
  description: 'รวมตารางเรียน งานที่ต้องส่ง วันสอบ และนัดหมายไว้ในที่เดียว พร้อมอีเมลเตือนก่อนถึงกำหนด',
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" className={`${thai.variable} ${mono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
