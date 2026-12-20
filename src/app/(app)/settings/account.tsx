'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useApp } from '@/components/app-provider';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Banner } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/form';
import { Section } from '@/components/ui/section';
import { changeEmail, changePassword, deleteAccount, logout } from '@/actions/account';
import { forgotSchema, resetSchema } from '@/lib/validations';

const CONFIRM = 'ลบบัญชี';

function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-48"><h3 className="font-medium">{title}</h3><p className="text-sm break-words text-ink-muted">{hint}</p></div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * อีเมล รหัสผ่าน การออกจากระบบ และการลบบัญชี เรียก Server Actions ใน src/actions/account.ts
 */
export function Account() {
  const { data, toast } = useApp();
  const [open, setOpen] = useState<'email' | 'password' | 'delete' | null>(null);
  const close = () => setOpen(null);

  return (
    <Section icon="settings" title="บัญชี">
      <div>
        <Row title="อีเมล" hint={data.profile.email}><Button variant="secondary" size="sm" onClick={() => setOpen('email')}>เปลี่ยนอีเมล</Button></Row>
        <Row title="รหัสผ่าน" hint="ใช้อย่างน้อย 8 ตัวอักษร"><Button variant="secondary" size="sm" onClick={() => setOpen('password')}>เปลี่ยนรหัสผ่าน</Button></Row>
        <Row title="ข้อมูลของฉัน" hint="ไฟล์ JSON ของภาคเรียนที่เลือกและการตั้งค่า"><a className="sf-btn sf-btn-secondary sf-btn-sm" href="/api/export" download>ดาวน์โหลด</a></Row>
        <Row title="ออกจากระบบ" hint="เลือกเฉพาะเครื่องนี้ หรือทุกเครื่องที่เคยเข้า">
          <Button variant="secondary" size="sm" onClick={() => logout()}>ออกจากระบบ</Button>
          <Button variant="ghost" size="sm" onClick={() => logout(true)}>ออกทุกอุปกรณ์</Button>
        </Row>
        <Row title="ลบบัญชี" hint="ลบข้อมูลการเรียนทั้งหมด กู้คืนไม่ได้"><Button variant="ghost" size="sm" className="text-danger" onClick={() => setOpen('delete')}>ลบบัญชี</Button></Row>
      </div>
      <Dialog open={open === 'email'} onClose={close} title="เปลี่ยนอีเมล"><EmailForm onClose={close} /></Dialog>
      <Dialog open={open === 'password'} onClose={close} title="เปลี่ยนรหัสผ่าน"><PasswordForm onClose={close} /></Dialog>
      <Dialog open={open === 'delete'} onClose={close} title="ลบบัญชีถาวร"
        description="ภาคเรียน รายวิชา ตารางเรียน งาน และกิจกรรมทั้งหมดจะถูกลบและกู้คืนไม่ได้">
        <DeleteForm onClose={close} />
      </Dialog>
    </Section>
  );
}

function Actions({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return <div className="sf-dialog-actions"><Button variant="secondary" onClick={onClose}>ยกเลิก</Button>{children}</div>;
}

function EmailForm({ onClose }: { onClose: () => void }) {
  const { data, toast } = useApp();
  const [failed, setFailed] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: data.profile.email } });
  return (
    <form className="mt-2 grid gap-4" noValidate onSubmit={handleSubmit(async (v) => {
      const r = await changeEmail(v);
      if (r.error) return setFailed(r.error);
      toast('ส่งลิงก์ยืนยันไปที่อีเมลใหม่แล้ว'); onClose();
    })}>
      <Banner>เราจะส่งลิงก์ยืนยันไปที่อีเมลใหม่ อีเมลจะเปลี่ยนเมื่อกดลิงก์</Banner>
      {failed && <Banner tone="danger">{failed}</Banner>}
      <Field label="อีเมลใหม่" required error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
      <Actions onClose={onClose}><Button type="submit">บันทึกอีเมล</Button></Actions>
    </form>
  );
}

function PasswordForm({ onClose }: { onClose: () => void }) {
  const { toast } = useApp();
  const [failed, setFailed] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(resetSchema), defaultValues: { password: '', confirm: '' } });
  return (
    <form className="mt-2 grid gap-4" noValidate onSubmit={handleSubmit(async (v) => {
      const r = await changePassword(v);
      if (r.error) return setFailed(r.error);
      toast('เปลี่ยนรหัสผ่านแล้ว'); onClose();
    })}>
      {failed && <Banner tone="danger">{failed}</Banner>}
      <Field label="รหัสผ่านใหม่" required hint="อย่างน้อย 8 ตัวอักษร" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register('password')} /></Field>
      <Field label="ยืนยันรหัสผ่านใหม่" required error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register('confirm')} /></Field>
      <Actions onClose={onClose}><Button type="submit">เปลี่ยนรหัสผ่าน</Button></Actions>
    </form>
  );
}

function DeleteForm({ onClose }: { onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  return (
    <form className="mt-2" noValidate onSubmit={async (e) => {
      e.preventDefault();
      if (typed.trim() !== CONFIRM) return setError(`พิมพ์ “${CONFIRM}” ให้ตรงก่อน`);
      const r = await deleteAccount(); // สำเร็จแล้วจะพากลับหน้าแรกเอง
      if (r?.error) setError(r.error);
    }}>
      <Field label={`พิมพ์ “${CONFIRM}” เพื่อยืนยัน`} required error={error || undefined}>
        <Input autoComplete="off" value={typed} onChange={(e) => { setTyped(e.target.value); setError(''); }} />
      </Field>
      <Actions onClose={onClose}><Button type="submit" variant="danger">ลบบัญชีถาวร</Button></Actions>
    </form>
  );
}
