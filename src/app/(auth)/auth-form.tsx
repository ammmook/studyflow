'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Banner, EmptyState } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/form';
import { changePassword, login, requestReset, signup } from '@/actions/account';
import { forgotSchema, loginSchema, resetSchema, signupSchema } from '@/lib/validations';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';
type Values = { full_name: string; email: string; password: string; confirm: string };
const COPY = {
  login: { title: 'เข้าสู่ระบบ', submit: 'เข้าสู่ระบบ', schema: loginSchema },
  signup: { title: 'สมัครสมาชิก', submit: 'สมัครสมาชิก', schema: signupSchema },
  forgot: { title: 'ลืมรหัสผ่าน', submit: 'ส่งลิงก์ตั้งรหัสผ่าน', schema: forgotSchema },
  reset: { title: 'ตั้งรหัสผ่านใหม่', submit: 'บันทึกรหัสผ่านใหม่', schema: resetSchema },
};
const LINK = 'font-medium text-brand underline underline-offset-2';

/** ฟอร์มเข้าสู่ระบบ สมัคร และตั้งรหัสผ่านใหม่ ส่งไปที่ Supabase Auth ผ่าน Server Actions */
export function AuthForm({ mode, next, need }: { mode: Mode; next?: string; need?: boolean }) {
  const { title, submit, schema } = COPY[mode];
  const [sent, setSent] = useState('');
  const [failed, setFailed] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema) as unknown as Resolver<Values>,
    defaultValues: { full_name: '', email: '', password: '', confirm: '' },
  });
  async function submitted(v: Values) {
    setFailed('');
    const result = await { login: () => login(v, next ?? null), signup: () => signup(v), forgot: () => requestReset(v), reset: () => changePassword(v) }[mode]();
    if (result?.error) return setFailed(result.error);
    setSent(v.email || 'ok');
  }

  if (sent) {
    return (
      <EmptyState art="success"
        title={mode === 'reset' ? 'ตั้งรหัสผ่านใหม่แล้ว' : mode === 'signup' ? 'ยืนยันอีเมลเพื่อเริ่มใช้งาน' : 'ตรวจอีเมลของคุณ'}
        action={<Link href={mode === 'reset' ? '/dashboard' : '/login'} className="sf-btn sf-btn-primary">{mode === 'reset' ? 'ไปหน้าแอป' : 'เข้าสู่ระบบ'}</Link>}>
        {mode === 'reset' ? 'ใช้รหัสผ่านใหม่ในการเข้าสู่ระบบครั้งถัดไป'
          : mode === 'forgot' ? `ถ้า ${sent} มีบัญชีอยู่ จะได้รับลิงก์ตั้งรหัสผ่านใหม่` : `กดลิงก์ยืนยันที่ส่งไปยัง ${sent}`}
      </EmptyState>
    );
  }
  return (
    <>
      <h1 className="text-[28px] leading-10 font-semibold">{title}</h1>
      {need && <div className="mt-4"><Banner tone="warning">กรุณาเข้าสู่ระบบก่อนใช้งานฟังก์ชันนี้</Banner></div>}
      {mode === 'forgot' && <p className="mt-1 text-ink-muted">ใส่อีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้</p>}
      {failed && <div className="mt-5"><Banner tone="danger">{failed}</Banner></div>}
      <form className="mt-6 grid gap-4" noValidate onSubmit={handleSubmit(submitted)}>
        {mode === 'signup' && <Field label="ชื่อ" required error={errors.full_name?.message}><Input autoComplete="name" {...register('full_name')} /></Field>}
        {mode !== 'reset' && <Field label="อีเมล" required error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>}
        {mode !== 'forgot' && (
          <Field label={mode === 'reset' ? 'รหัสผ่านใหม่' : 'รหัสผ่าน'} required hint={mode !== 'login' ? 'อย่างน้อย 8 ตัวอักษร' : undefined} error={errors.password?.message}>
            <Input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...register('password')} />
          </Field>
        )}
        {mode === 'reset' && <Field label="ยืนยันรหัสผ่านใหม่" required error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register('confirm')} /></Field>}
        {mode === 'login' && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/forgot-password" className={`text-sm ${LINK}`}>ลืมรหัสผ่าน</Link>
          </div>
        )}
        <Button type="submit" size="lg" block loading={isSubmitting}>{submit}</Button>
        {mode === 'signup' && <p className="text-center text-sm text-ink-muted">การสมัครถือว่ายอมรับ <Link href="/terms" className={LINK}>เงื่อนไขการใช้งาน</Link> และ <Link href="/privacy" className={LINK}>นโยบายความเป็นส่วนตัว</Link></p>}
      </form>
      <p className="mt-6 text-center text-ink-muted">
        {mode === 'login' ? <>ยังไม่มีบัญชี <Link href="/signup" className={LINK}>สมัครสมาชิก</Link></> : <>มีบัญชีแล้ว <Link href="/login" className={LINK}>เข้าสู่ระบบ</Link></>}
      </p>
    </>
  );
}
