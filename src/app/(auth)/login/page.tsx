import type { Metadata } from 'next';
import { AuthForm } from '../auth-form';

export const metadata: Metadata = { title: 'เข้าสู่ระบบ' };
export default async function Page({ searchParams }: PageProps<'/login'>) {
  const { next, need } = await searchParams;
  return <AuthForm mode="login" next={typeof next === 'string' ? next : undefined} need={need === '1'} />;
}
