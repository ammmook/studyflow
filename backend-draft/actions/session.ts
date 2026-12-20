import 'server-only';
import { revalidatePath } from 'next/cache';
import type { z } from 'zod';
import { createUserClient, supabaseReady } from '@/lib/supabase/server';

export type Result = { error?: string };
type Db = Awaited<ReturnType<typeof createUserClient>>;

export const SAVE_FAILED = 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง';
export const BAD_INPUT = 'ข้อมูลไม่ครบหรือไม่ถูกต้อง ตรวจแล้วลองใหม่';
const NO_SESSION = 'กรุณาเข้าสู่ระบบก่อนใช้งานฟังก์ชันนี้';

/** ตรวจสิทธิ์และตรวจข้อมูลก่อนทุก action แล้วโหลดข้อมูลหน้าใหม่เมื่อสำเร็จ */
export async function mutate<S extends z.ZodType>(
  schema: S,
  input: unknown,
  run: (db: Db, value: z.output<S>, userId: string) => Promise<{ error: { code?: string; message: string } | null } | Result>,
): Promise<Result> {
  if (!supabaseReady) return { error: NO_SESSION };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: BAD_INPUT };
  const db = await createUserClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return { error: NO_SESSION };

  const { error } = await run(db, parsed.data, data.user.id);
  if (error) {
    if (typeof error === 'string') return { error };
    console.error('mutation failed', error.code, error.message);
    return { error: SAVE_FAILED };
  }
  revalidatePath('/', 'layout');
  return {};
}
