'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Banner, EmptyState } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { contactSchema, type ContactInput } from '@/lib/validations';

const TOPICS = [{ value: 'problem', label: 'แจ้งปัญหาการใช้งาน' }, { value: 'idea', label: 'เสนอแนะฟังก์ชัน' }, { value: 'other', label: 'เรื่องอื่น ๆ' }];

/** หน้าตาเท่านั้น ยังไม่ส่งข้อความไปที่ใด */
export function ContactForm() {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema), defaultValues: { email: '', topic: 'problem', message: '' },
  });
  if (done) {
    return (
      <EmptyState art="success" title="กรอกข้อมูลครบแล้ว" action={<Link href="/" className="sf-btn sf-btn-secondary">กลับหน้าแรก</Link>}>
        ตอนนี้เป็นตัวอย่าง ข้อความจึงยังไม่ถูกส่งออกไปจริง
      </EmptyState>
    );
  }
  return (
    <>
      <h1 className="text-[32px] leading-[44px] font-semibold">ติดต่อและแจ้งปัญหา</h1>
      <p className="mt-1 mb-5 text-ink-muted">บอกว่าเกิดอะไรขึ้นและอยู่หน้าไหน จะช่วยให้ตรวจสอบได้เร็วขึ้น</p>
      <Banner>ยังเป็นตัวอย่าง ข้อความที่พิมพ์จะไม่ถูกส่งหรือเก็บไว้</Banner>
      <form className="sf-form mt-6" noValidate onSubmit={handleSubmit(() => setDone(true))}>
        <div className="sf-form-grid">
          <Field label="อีเมลสำหรับตอบกลับ" required wide="narrow" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
          <Field label="หัวข้อ" wide="narrow"><Select {...register('topic')} options={TOPICS} /></Field>
          <Field label="รายละเอียด" required wide error={errors.message?.message}><Textarea rows={5} {...register('message')} /></Field>
        </div>
        <Button type="submit" className="mt-5">ส่งข้อความ</Button>
      </form>
    </>
  );
}
