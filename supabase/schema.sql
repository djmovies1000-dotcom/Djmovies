-- DJ Movies Supabase Auth + user roles schema
-- Run this in Supabase Dashboard > SQL Editor.
-- Supabase Auth owns auth.users and password hashing.

create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_phone_unique
  on public.profiles (phone)
  where phone is not null;

alter table public.profiles enable row level security;

-- Keep updated_at current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Make the first profile created the initial administrator.
-- The advisory lock prevents two simultaneous signups from both becoming admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text;
begin
  perform pg_advisory_xact_lock(982451653);

  select case
    when exists (select 1 from public.profiles) then 'customer'
    else 'admin'
  end into assigned_role;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.phone, ''),
    assigned_role
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Prevent a normal signed-in user from changing their own role or status.
-- Service-role/server-side admin operations can still update these fields.
create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.id
     and (new.role <> old.role or new.status <> old.status) then
    raise exception 'Users cannot change their own role or status';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_self_role_change on public.profiles;
create trigger profiles_prevent_self_role_change
before update on public.profiles
for each row execute function public.prevent_self_role_change();

-- Server-side role check used by RLS policies.
create or replace function private.is_active_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and status = 'active'
  );
$$;

revoke execute on function private.is_active_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_active_admin() to authenticated;

-- A user can read and edit their own profile, but cannot insert profiles or
-- update role/status from the browser. Admins can read and update all profiles.
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
on public.profiles for select
to authenticated
using ((select private.is_active_admin()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
on public.profiles for update
to authenticated
using ((select private.is_active_admin()))
with check ((select private.is_active_admin()));

-- No browser user may insert or delete profiles. The auth.users trigger owns
-- profile creation, and account deletion should happen through Auth Admin APIs.
drop policy if exists "No direct profile inserts" on public.profiles;
drop policy if exists "No direct profile deletes" on public.profiles;

-- Useful indexes for RLS and admin searches.
create index if not exists profiles_role_status_idx
  on public.profiles (role, status);
create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

-- Optional one-time promotion command for an existing account:
-- update public.profiles
-- set role = 'admin', status = 'active'
-- where id = 'AUTH-USER-UUID-HERE';
