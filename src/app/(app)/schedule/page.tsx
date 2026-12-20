import type { Metadata } from 'next';
import { Schedule } from './schedule';

export const metadata: Metadata = { title: 'ตารางเรียน' };
export default function Page() { return <Schedule />; }
