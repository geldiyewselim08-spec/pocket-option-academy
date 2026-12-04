-- Pocket Option Academy: run this in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  role text not null default 'student' check (role in ('admin','student')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER avoids recursive RLS checks when admin status is verified.
create or replace function public.is_active_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active = true
  );
$$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profile_read_self" on public.profiles;
create policy "profile_read_self" on public.profiles
for select to authenticated using (auth.uid() = id);

drop policy if exists "admin_read_all_profiles" on public.profiles;
create policy "admin_read_all_profiles" on public.profiles
for select to authenticated using (public.is_active_admin());

drop policy if exists "admin_update_profiles" on public.profiles;
create policy "admin_update_profiles" on public.profiles
for update to authenticated
using (public.is_active_admin() and role = 'student')
with check (public.is_active_admin() and role = 'student');

-- IMPORTANT: create your first admin in Supabase Auth, then insert/update its profile:
-- insert into public.profiles (id, username, display_name, role, active)
-- values ('AUTH_USER_UUID', 'admin', 'Mugallym', 'admin', true);
