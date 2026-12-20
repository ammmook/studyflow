import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** false = ยังไม่ได้ตั้งค่า Supabase เว็บจะแสดงเฉพาะข้อมูลตัวอย่าง */
export const supabaseReady = Boolean(url && key);

/** client ตามสิทธิ์ของผู้ใช้ที่เข้าสู่ระบบ (อยู่ใต้ RLS) */
export async function createUserClient() {
  const store = await cookies();
  return createServerClient(url!, key!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component เขียน cookie ไม่ได้ proxy.ts เป็นผู้ต่ออายุ session แทน
        }
      },
    },
  });
}

/** client ที่ข้าม RLS ใช้เฉพาะงานระบบ: ส่งแจ้งเตือนและลบบัญชี */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error('SUPABASE_SECRET_KEY is not configured');
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
