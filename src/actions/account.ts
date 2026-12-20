'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createAdminClient, createUserClient, supabaseReady } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safe-next';
import {
  forgotSchema, loginSchema, passwordSchema, profileSchema, readSchema, remindSchema, signupSchema, type ProfileInput, type RemindInput,
} from '@/lib/validations';
import { BAD_INPUT, mutate, type Result } from './session';

const NOT_READY = 'เว็บนี้ยังไม่ได้เชื่อมต่อฐานข้อมูล จึงยังสมัครหรือเข้าสู่ระบบไม่ได้';
const TOO_MANY = 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่';
const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export async function login(input: z.input<typeof loginSchema>, next: string | null): Promise<Result> {
  if (!supabaseReady) return { error: NOT_READY };
  const v = loginSchema.safeParse(input);
  if (!v.success) return { error: BAD_INPUT };
  const db = await createUserClient();
  const { error } = await db.auth.signInWithPassword(v.data);
  if (error?.status === 429) return { error: TOO_MANY };
  // ข้อความเดียวทุกกรณี เพื่อไม่บอกว่าอีเมลใดมีบัญชีอยู่
  if (error) return { error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่ได้ยืนยันอีเมล' };
  redirect(safeNext(next));
}

export async function signup(input: z.input<typeof signupSchema>): Promise<Result> {
  if (!supabaseReady) return { error: NOT_READY };
  const v = signupSchema.safeParse(input);
  if (!v.success) return { error: BAD_INPUT };
  const db = await createUserClient();
  const { error } = await db.auth.signUp({
    email: v.data.email,
    password: v.data.password,
    options: { data: { full_name: v.data.full_name }, emailRedirectTo: `${site()}/auth/callback?next=/dashboard` },
  });
  if (error?.status === 429) return { error: TOO_MANY };
  if (error?.code === 'weak_password') return { error: 'รหัสผ่านเดาง่ายเกินไป ลองใช้รหัสที่ยาวขึ้น' };
  if (error && error.code !== 'user_already_exists') {
    console.error('signup failed', error.code);
    return { error: 'สมัครไม่สำเร็จ ลองใหม่อีกครั้ง' };
  }
  // ไม่มีอีเมลยืนยัน (ปิด Confirm email ใน Supabase) จึงล้าง session ที่สมัครสร้างให้ แล้วให้ล็อกอินเอง
  await db.auth.signOut();
  redirect('/login');
}

export async function requestReset(input: z.input<typeof forgotSchema>): Promise<Result> {
  if (!supabaseReady) return { error: NOT_READY };
  const v = forgotSchema.safeParse(input);
  if (!v.success) return { error: BAD_INPUT };
  const db = await createUserClient();
  const { error } = await db.auth.resetPasswordForEmail(v.data.email, {
    redirectTo: `${site()}/auth/callback?next=/reset-password`,
  });
  return error?.status === 429 ? { error: TOO_MANY } : {};
}

export async function changePassword(input: z.input<typeof passwordSchema>): Promise<Result> {
  return mutate(passwordSchema, input, async (db, v) => {
    const { error } = await db.auth.updateUser({ password: v.password });
    if (error?.code === 'same_password') return { error: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม' };
    if (error?.code === 'weak_password') return { error: 'รหัสผ่านเดาง่ายเกินไป ลองใช้รหัสที่ยาวขึ้น' };
    if (error?.code === 'reauthentication_needed') return { error: 'ออกจากระบบแล้วเข้าสู่ระบบใหม่ก่อนเปลี่ยนรหัสผ่าน' };
    return { error };
  });
}

export async function logout(everywhere = false): Promise<void> {
  if (supabaseReady) {
    const db = await createUserClient();
    await db.auth.signOut({ scope: everywhere === true ? 'global' : 'local' });
  }
  redirect('/');
}

export async function saveProfile(input: ProfileInput): Promise<Result> {
  return mutate(profileSchema, input, async (db, v, userId) => db.from('studyflow_profiles').update(v).eq('id', userId));
}
export async function changeEmail(input: z.input<typeof forgotSchema>): Promise<Result> {
  return mutate(forgotSchema, input, async (db, v) => {
    const { error } = await db.auth.updateUser({ email: v.email }, { emailRedirectTo: `${site()}/auth/callback?next=/settings` });
    return error ? { error: 'เปลี่ยนอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง' } : {};
  });
}
export async function saveRead(ids: string[]): Promise<Result> {
  return mutate(readSchema, ids, async (db, v, userId) => db.from('studyflow_profiles').update({ read_notifications: v }).eq('id', userId));
}
export async function finishTutorial(): Promise<Result> {
  return mutate(z.null(), null, async (db, _v, userId) => db.from('studyflow_profiles').update({ tutorial_done: true }).eq('id', userId));
}
export async function saveReminders(input: RemindInput): Promise<Result> {
  return mutate(remindSchema, input, async (db, v, userId) => db.from('studyflow_profiles').update(v).eq('id', userId));
}

export async function deleteAccount(): Promise<Result> {
  const result = await mutate(z.null(), null, async (db, _v, userId) => {
    // ลบเฉพาะข้อมูล StudyFlow ของคนนี้ ไม่ลบบัญชี auth เพราะ Supabase โปรเจกต์นี้ใช้ร่วมกับเว็บอื่น
    // ลบภาคเรียนแล้ว course, slot, task, subtask, event ถูกลบตามด้วย cascade
    const admin = createAdminClient();
    for (const t of ['studyflow_notifications', 'studyflow_reminders', 'studyflow_academic_terms'] as const) {
      const { error } = await admin.from(t).delete().eq('user_id', userId);
      if (error) return { error };
    }
    const { error } = await admin.from('studyflow_profiles').delete().eq('id', userId);
    if (!error) await db.auth.signOut({ scope: 'local' });
    return { error };
  });
  if (result.error) return { error: 'ลบบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง' };
  redirect('/');
}
