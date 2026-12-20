-- จำว่าผู้ใช้ดูแนะนำการใช้งานแล้ว (เก็บที่บัญชี เปลี่ยนเครื่องก็ไม่เด้งซ้ำ)
alter table public.studyflow_profiles add column if not exists tutorial_done boolean not null default false;
-- ผู้ที่มีข้อมูลอยู่แล้วคือใช้งานเป็นแล้ว ไม่ต้องเห็นทัวร์ ผู้ใช้ที่ยังไม่เคยสร้างภาคเรียนจะได้เห็นครั้งแรก
update public.studyflow_profiles p set tutorial_done = true
  where exists (select 1 from public.studyflow_academic_terms t where t.user_id = p.id);
