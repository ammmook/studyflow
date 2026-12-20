import type { Metadata } from 'next';
import { Calendar } from './calendar';

export const metadata: Metadata = { title: 'ปฏิทิน' };
export default function Page() { return <Calendar />; }
