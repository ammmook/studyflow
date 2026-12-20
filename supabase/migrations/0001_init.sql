-- StudyFlow MVP
-- ทุกตารางมีเจ้าของและเปิด RLS: เจ้าของเห็นและแก้ได้เฉพาะแถวของตัวเอง
-- foreign key แบบ (id, user_id) ทำให้อ้างถึงแถวของคนอื่นไม่ได้ แม้จะรู้ id

create table public.studyflow_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  timezone text not null default 'Asia/Bangkok',
  email_enabled boolean not null default true,
  remind_days smallint[] not null default '{3,1}',
  remind_overdue boolean not null default true,
  quiet_start time,
  quiet_end time,
  avatar text not null default '' check (char_length(avatar) <= 2800000),
  remind_hours smallint check (remind_hours between 1 and 72),
  remind_exam boolean not null default true,
  remind_busy boolean not null default true,
  daily_summary boolean not null default true,
  weekly_summary boolean not null default false,
  summary_time time not null default '07:00',
  read_notifications text[] not null default '{}' check (cardinality(read_notifications) <= 500),
  created_at timestamptz not null default now()
);

create table public.studyflow_academic_terms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year smallint not null check (year between 2500 and 2700),
  semester text not null check (semester in ('1', '2', 'summer')),
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_on > starts_on),
  unique (id, user_id),
  unique (user_id, year, semester)
);
create unique index studyflow_academic_terms_one_current
  on public.studyflow_academic_terms (user_id) where is_current;

create table public.studyflow_courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  term_id uuid not null,
  code text not null check (char_length(code) between 1 and 20),
  name text not null check (char_length(name) between 1 and 120),
  instructor text not null default '',
  contact text not null default '',
  goal text not null default '' check (goal in ('', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D')),
  credits smallint not null default 3 check (credits between 0 and 12),
  color smallint not null default 1 check (color between 1 and 6),
  link text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (term_id, user_id) references public.studyflow_academic_terms (id, user_id) on delete cascade
);
create index studyflow_courses_term on public.studyflow_courses (term_id, user_id);
create index studyflow_courses_user on public.studyflow_courses (user_id);

create table public.studyflow_class_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id uuid not null,
  day smallint not null check (day between 0 and 6), -- 0 = จันทร์
  starts_at time not null,
  ends_at time not null,
  mode text not null default 'onsite' check (mode in ('onsite', 'online', 'hybrid')),
  room text not null default '',
  link text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (course_id, user_id) references public.studyflow_courses (id, user_id) on delete cascade
);
create index studyflow_class_schedules_course on public.studyflow_class_schedules (course_id, user_id);
create index studyflow_class_schedules_user on public.studyflow_class_schedules (user_id);

create table public.studyflow_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  term_id uuid not null,
  course_id uuid,
  title text not null check (char_length(title) between 1 and 160),
  details text not null default '',
  kind text not null default 'individual'
    check (kind in ('individual', 'group', 'exercise', 'report', 'presentation', 'project')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  -- "เลยกำหนด" คำนวณจาก due_at จึงไม่เก็บเป็นสถานะ
  status text not null default 'todo' check (status in ('todo', 'doing', 'review', 'submitted', 'done')),
  due_at timestamptz not null,
  submitted_at timestamptz,
  link text not null default '',
  assigned_on date,
  full_score numeric check (full_score between 0 and 1000),
  submit_via text not null default '',
  doc_link text not null default '',
  members text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (term_id, user_id) references public.studyflow_academic_terms (id, user_id) on delete cascade,
  foreign key (course_id, user_id) references public.studyflow_courses (id, user_id) on delete set null (course_id)
);
create index studyflow_tasks_term on public.studyflow_tasks (term_id, user_id);
create index studyflow_tasks_course on public.studyflow_tasks (course_id, user_id);
create index studyflow_tasks_user on public.studyflow_tasks (user_id);
create index studyflow_tasks_open_due on public.studyflow_tasks (due_at) where status not in ('submitted', 'done');

-- บันทึกเวลาส่งจริงให้อัตโนมัติ
create function public.studyflow_set_submitted_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status in ('submitted', 'done') then
    new.submitted_at := coalesce(new.submitted_at, now());
  else
    new.submitted_at := null;
  end if;
  return new;
end $$;
create trigger studyflow_tasks_submitted_at before insert or update on public.studyflow_tasks
  for each row execute function public.studyflow_set_submitted_at();

create table public.studyflow_subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.studyflow_tasks (id, user_id) on delete cascade
);
create index studyflow_subtasks_task on public.studyflow_subtasks (task_id, user_id);
create index studyflow_subtasks_user on public.studyflow_subtasks (user_id);

create table public.studyflow_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  term_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  category text not null default 'meeting' check (category in ('meeting', 'exam', 'study', 'activity', 'personal')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  place text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (term_id, user_id) references public.studyflow_academic_terms (id, user_id) on delete cascade
);
create index studyflow_events_term on public.studyflow_events (term_id, user_id);
create index studyflow_events_user on public.studyflow_events (user_id);

-- หนึ่งแถวต่อการเตือนหนึ่งครั้ง ใช้กันส่งซ้ำ: days_before = -1 คือเลยกำหนดแล้ว
create table public.studyflow_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null,
  due_at timestamptz not null,
  days_before smallint not null,
  email_status text not null default 'skipped' check (email_status in ('pending', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  unique (task_id, due_at, days_before),
  foreign key (task_id, user_id) references public.studyflow_tasks (id, user_id) on delete cascade
);
create index studyflow_reminders_user on public.studyflow_reminders (user_id);

create table public.studyflow_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid,
  kind text not null check (kind in ('due', 'overdue')),
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.studyflow_tasks (id, user_id) on delete cascade
);
create index studyflow_notifications_user on public.studyflow_notifications (user_id, created_at desc);
create index studyflow_notifications_task on public.studyflow_notifications (task_id, user_id);

-- ---------- RLS ----------
alter table public.studyflow_profiles enable row level security;
create policy "own profile: read" on public.studyflow_profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "own profile: update" on public.studyflow_profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['academic_terms', 'courses', 'class_schedules', 'tasks', 'subtasks', 'events'] loop
    execute format('alter table public.%I enable row level security', 'studyflow_' || t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', 'studyflow_' || t);
  end loop;
end $$;

-- ระบบเป็นผู้เขียนแจ้งเตือน ผู้ใช้อ่านและทำเครื่องหมายว่าอ่านแล้วได้เท่านั้น
alter table public.studyflow_reminders enable row level security;
create policy "own rows: read" on public.studyflow_reminders for select to authenticated
  using (user_id = (select auth.uid()));
alter table public.studyflow_notifications enable row level security;
create policy "own rows: read" on public.studyflow_notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own rows: mark read" on public.studyflow_notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.studyflow_profiles, public.studyflow_academic_terms, public.studyflow_courses,
  public.studyflow_class_schedules, public.studyflow_tasks, public.studyflow_subtasks, public.studyflow_events,
  public.studyflow_reminders, public.studyflow_notifications from anon, authenticated;
grant select, update on public.studyflow_profiles to authenticated;
grant select, insert, update, delete on public.studyflow_academic_terms, public.studyflow_courses,
  public.studyflow_class_schedules, public.studyflow_tasks, public.studyflow_subtasks, public.studyflow_events
  to authenticated;
grant select on public.studyflow_reminders, public.studyflow_notifications to authenticated;
grant update (read_at) on public.studyflow_notifications to authenticated;
grant all on public.studyflow_profiles, public.studyflow_academic_terms, public.studyflow_courses,
  public.studyflow_class_schedules, public.studyflow_tasks, public.studyflow_subtasks, public.studyflow_events,
  public.studyflow_reminders, public.studyflow_notifications to service_role;

-- ---------- functions ----------
create function public.studyflow_handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.studyflow_profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80));
  return new;
end $$;
revoke execute on function public.studyflow_handle_new_user() from public, anon, authenticated;
create trigger studyflow_on_auth_user_created after insert on auth.users
  for each row execute function public.studyflow_handle_new_user();

-- ผู้ใช้ที่มีอยู่ก่อนรัน migration นี้ (โปรเจกต์ Supabase ที่ใช้ร่วมกับแอปอื่น) ยังไม่มีโปรไฟล์ จึงเติมให้
insert into public.studyflow_profiles (id, full_name)
select u.id, left(coalesce(u.raw_user_meta_data ->> 'full_name', ''), 80) from auth.users u
where not exists (select 1 from public.studyflow_profiles p where p.id = u.id);

-- สลับภาคเรียนปัจจุบันในคำสั่งเดียว (ทำงานภายใต้ RLS ของผู้เรียก)
create function public.studyflow_set_current_term(p_term_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.studyflow_academic_terms where id = p_term_id and user_id = auth.uid()) then
    raise exception 'term not found';
  end if;
  update public.studyflow_academic_terms set is_current = false
    where user_id = auth.uid() and is_current and id <> p_term_id;
  update public.studyflow_academic_terms set is_current = true
    where id = p_term_id and user_id = auth.uid();
end $$;
revoke execute on function public.studyflow_set_current_term(uuid) from public, anon;
grant execute on function public.studyflow_set_current_term(uuid) to authenticated;
