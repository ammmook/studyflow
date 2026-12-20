import type { Metadata } from 'next';
import { Tasks } from './tasks';

export const metadata: Metadata = { title: 'งานที่ต้องส่ง' };
export default async function Page({ searchParams }: PageProps<'/tasks'>) {
  const { show } = await searchParams;
  return <Tasks key={String(show)} initialShow={show === 'finished' ? 'finished' : 'open'} />;
}
