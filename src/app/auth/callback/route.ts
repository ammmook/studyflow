import { NextResponse, type NextRequest } from 'next/server';
import { createUserClient, supabaseReady } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safe-next';

/** ปลายทางของลิงก์ยืนยันอีเมลและลิงก์ตั้งรหัสผ่านใหม่ */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  if (code && supabaseReady) {
    const db = await createUserClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext(searchParams.get('next')), origin));
  }
  return NextResponse.redirect(new URL('/login?reason=link', origin));
}
