import { createUserClient, supabaseReady } from '@/lib/supabase/server';

/** ดาวน์โหลดข้อมูลทั้งหมดของผู้ใช้เป็น JSON */
export async function GET() {
  if (!supabaseReady) return new Response('Unauthorized', { status: 401 });
  const db = await createUserClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return new Response('Unauthorized', { status: 401 });

  const names = ['profiles', 'academic_terms', 'courses', 'class_schedules', 'tasks', 'subtasks', 'events', 'notifications'];
  const rows = await Promise.all(names.map((n) => db.from(`studyflow_${n}`).select('*')));
  if (rows.some((r) => r.error)) return new Response('Export failed', { status: 500 });
  const body = Object.fromEntries(names.map((n, i) => [n, rows[i].data]));
  return Response.json(body, {
    headers: { 'Content-Disposition': 'attachment; filename="studyflow-data.json"', 'Cache-Control': 'no-store' },
  });
}
