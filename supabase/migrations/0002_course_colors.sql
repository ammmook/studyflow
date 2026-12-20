-- สีประจำวิชาเพิ่มจาก 6 เป็น 12 สี
alter table public.studyflow_courses drop constraint if exists studyflow_courses_color_check;
alter table public.studyflow_courses add constraint studyflow_courses_color_check check (color between 1 and 12);
