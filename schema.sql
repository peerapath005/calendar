-- =====================================================
-- schema.sql : รันใน Supabase > SQL Editor (รันซ้ำได้ ไม่พัง)
-- ระบบลงทะเบียนเพื่อดูปฏิทินกิจกรรม วิทยาลัยเทคนิคนางรอง
-- =====================================================

-- 1) ตารางโปรไฟล์ผู้ใช้ (เชื่อมกับ auth.users)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  user_type   text check (user_type in ('student', 'college_student', 'staff')),
  id_number   text,
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

-- 2) ตารางกิจกรรม
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  location    text,
  start_date  date not null,
  end_date    date not null,
  start_time  time,
  end_time    time,
  status      text not null default 'planned'
              check (status in ('planned', 'ongoing', 'completed', 'cancelled')),
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  constraint events_date_check check (end_date >= start_date)
);

create index if not exists events_start_date_idx on public.events (start_date);

-- 3) Trigger: สร้างโปรไฟล์อัตโนมัติเมื่อมีผู้สมัครใหม่
--    (role จะเป็น 'user' เสมอ ผู้สมัครกำหนดเองไม่ได้)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, user_type, id_number)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    case when new.raw_user_meta_data ->> 'user_type' in ('student', 'college_student', 'staff')
         then new.raw_user_meta_data ->> 'user_type' end,
    new.raw_user_meta_data ->> 'id_number'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4) ฟังก์ชันตรวจว่าเป็นผู้ดูแลหรือไม่
create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- 5) Row Level Security
alter table public.profiles enable row level security;
alter table public.events   enable row level security;

-- profiles: ดูได้เฉพาะของตัวเอง (admin ดูได้ทั้งหมด) และไม่มี policy แก้ไข
--           จึงแก้ role ตัวเองจากฝั่งเว็บไม่ได้
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- events: เฉพาะผู้ที่เข้าสู่ระบบแล้วเท่านั้นที่ดูได้ (ผู้ไม่ได้ล็อกอินดูไม่ได้)
drop policy if exists "events_select" on public.events;
create policy "events_select" on public.events
  for select to authenticated
  using (true);

-- events: เฉพาะ admin เพิ่ม/แก้ไข/ลบ
drop policy if exists "events_insert" on public.events;
create policy "events_insert" on public.events
  for insert to authenticated with check (public.is_admin());

drop policy if exists "events_update" on public.events;
create policy "events_update" on public.events
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "events_delete" on public.events;
create policy "events_delete" on public.events
  for delete to authenticated using (public.is_admin());

-- 6) ตัวอย่างกิจกรรม (ลบได้ / รันซ้ำจะไม่เพิ่มซ้ำ)
insert into public.events (title, description, location, start_date, end_date, start_time, end_time, status)
select * from (values
  ('ปัจฉิมนิเทศนักศึกษา', 'ปัจฉิมนิเทศนักศึกษาชั้นปีสุดท้าย', 'ห้องประชุมใหญ่', date '2026-12-01', date '2026-12-01', time '09:00', time '12:00', 'ongoing'),
  ('พิธีไหว้ครูและครอบครู', 'พิธีไหว้ครูประจำปีการศึกษา', 'หอประชุมวิทยาลัย', date '2026-12-10', date '2026-12-10', time '08:30', time '12:00', 'planned'),
  ('กีฬาสีภายในวิทยาลัย', 'การแข่งขันกีฬาสีประจำปี', 'สนามกีฬาวิทยาลัย', date '2026-12-15', date '2026-12-17', time '08:00', time '16:00', 'planned')
) as v(title, description, location, start_date, end_date, start_time, end_time, status)
where not exists (select 1 from public.events);

-- 7) วิธีตั้งผู้ดูแลระบบ: สมัครสมาชิกในเว็บก่อน แล้วรันคำสั่งนี้ (เปลี่ยนอีเมล)
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'admin@example.com');
