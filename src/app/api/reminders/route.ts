import { timingSafeEqual } from 'node:crypto';
import { sendReminders } from '@/lib/email/send-reminders';
import { createAdminClient } from '@/lib/supabase/server';

export const maxDuration = 60;

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header), b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Vercel Cron เรียกตามเวลาใน vercel.json */
export async function GET(request: Request) {
  if (!authorized(request.headers.get('authorization'))) return new Response('Unauthorized', { status: 401 });
  return Response.json(await sendReminders(createAdminClient()));
}
