import type { Metadata } from 'next';
import { Courses } from './courses';

export const metadata: Metadata = { title: 'รายวิชา' };
export default function Page() { return <Courses />; }
