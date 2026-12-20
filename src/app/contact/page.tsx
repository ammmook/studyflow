import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { ContactForm } from './contact-form';

export const metadata: Metadata = { title: 'ติดต่อและแจ้งปัญหา' };
export default function Contact() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-[560px] px-4 py-12 sm:px-6"><ContactForm /></div>
    </PublicShell>
  );
}
