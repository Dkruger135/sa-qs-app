create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  role text not null default 'homeowner'
    check (role in ('homeowner', 'builder', 'quantity-surveyor')),
  requested_role text
    check (requested_role is null or requested_role in ('homeowner', 'builder', 'quantity-surveyor')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

grant select on public.profiles to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested text := new.raw_user_meta_data ->> 'requested_role';
  display_name text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
begin
  if requested not in ('homeowner', 'builder', 'quantity-surveyor') then
    requested := 'homeowner';
  end if;

  insert into public.profiles (id, username, role, requested_role)
  values (
    new.id,
    coalesce(display_name, split_part(new.email, '@', 1)),
    'homeowner',
    requested
  );
  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.user_has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = required_role
  );
$$;

revoke all on function public.user_has_role(text) from public, anon;
grant execute on function public.user_has_role(text) to authenticated;

create table if not exists public.regional_management_rates (
  region_id text primary key,
  site_manager_pct numeric(5, 2)
    check (site_manager_pct is null or site_manager_pct between 0 and 100),
  project_manager_pct numeric(5, 2)
    check (project_manager_pct is null or project_manager_pct between 0 and 100),
  source text not null default '',
  verified_on date,
  updated_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.regional_management_rates enable row level security;

create policy "Authenticated users can read regional management rates"
  on public.regional_management_rates for select to authenticated
  using (true);

create policy "Builders and QSs can add regional management rates"
  on public.regional_management_rates for insert to authenticated
  with check (
    updated_by = (select auth.uid())
    and (
      public.user_has_role('builder')
      or public.user_has_role('quantity-surveyor')
    )
  );

create policy "Builders and QSs can update regional management rates"
  on public.regional_management_rates for update to authenticated
  using (
    public.user_has_role('builder')
    or public.user_has_role('quantity-surveyor')
  )
  with check (
    updated_by = (select auth.uid())
    and (
      public.user_has_role('builder')
      or public.user_has_role('quantity-surveyor')
    )
  );

grant select on public.regional_management_rates to authenticated;
grant insert, update on public.regional_management_rates to authenticated;

create or replace function public.set_regional_rate_audit_fields()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_regional_rate_audit_fields() from public, anon, authenticated;

drop trigger if exists set_regional_rate_audit_fields on public.regional_management_rates;
create trigger set_regional_rate_audit_fields
  before insert or update on public.regional_management_rates
  for each row execute procedure public.set_regional_rate_audit_fields();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plan-files', 'plan-files', false, 52428800, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = array['application/pdf'];

create policy "Users can upload plans to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'plan-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can read plans in their own folder"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'plan-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete plans in their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'plan-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create table if not exists public.plan_analysis_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.plan_analysis_usage enable row level security;
revoke all on public.plan_analysis_usage from anon, authenticated;
grant all on public.plan_analysis_usage to service_role;

create or replace function public.consume_plan_analysis(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  day_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  analyses_today integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service role required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  select count(*) into analyses_today
  from public.plan_analysis_usage
  where user_id = p_user_id and created_at >= day_start;

  if analyses_today >= 5 then
    return false;
  end if;

  insert into public.plan_analysis_usage (user_id) values (p_user_id);
  return true;
end;
$$;

revoke all on function public.consume_plan_analysis(uuid) from public, anon, authenticated;
grant execute on function public.consume_plan_analysis(uuid) to service_role;
