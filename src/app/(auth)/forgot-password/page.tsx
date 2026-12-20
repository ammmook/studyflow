import type { Metadata } from 'next';
import { AuthForm } from '../auth-form';

export const metadata: Metadata = { title: 'ตั้งรหัสผ่านใหม่' };
export default function Page() { return <AuthForm mode="forgot" />; }
