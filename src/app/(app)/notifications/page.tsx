import type { Metadata } from 'next';
import { Notifications } from './notifications';

export const metadata: Metadata = { title: 'การแจ้งเตือน' };
export default function Page() { return <Notifications />; }
