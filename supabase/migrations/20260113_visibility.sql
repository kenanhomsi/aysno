-- Migration: Company/Contact Visibility via Join Tables
-- Implements per-company/contact viewer lists with RLS policies
-- Contacts inherit company visibility by default, with optional override

-- =========================
-- 1) Join Tables
-- =========================

create table if not exists public.company_viewer (
  company_id uuid not null references public.company(id) on delete cascade,
  user_id uuid not null references public.app_user(id) on delete cascade,
  granted_by uuid null references public.app_user(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create index if not exists company_viewer_user_id_idx on public.company_viewer(user_id);
create index if not exists company_viewer_company_id_idx on public.company_viewer(company_id);

create table if not exists public.contact_viewer (
  contact_id uuid not null references public.contact(id) on delete cascade,
  user_id uuid not null references public.app_user(id) on delete cascade,
  granted_by uuid null references public.app_user(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (contact_id, user_id)
);

create index if not exists contact_viewer_user_id_idx on public.contact_viewer(user_id);
create index if not exists contact_viewer_contact_id_idx on public.contact_viewer(contact_id);

-- =========================
-- 2) Helper Functions for RLS
-- =========================

-- Check if current user is data_entry role
create or replace function public.is_data_entry()
returns boolean
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_role text;
begin
  select au.role into v_role
  from public.app_user au
  where au.id = auth.uid();
  
  return coalesce(v_role = 'data_entry', false);
end;
$$;

-- Check if user can view a company
-- Returns true if: admin OR owner OR in viewer list
create or replace function public.can_view_company(p_company_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.company c
      where c.id = p_company_id
        and c.owner_id = auth.uid()
    )
    or exists (
      select 1
      from public.company_viewer cv
      where cv.company_id = p_company_id
        and cv.user_id = auth.uid()
    )
$$;

-- Check if user can view a contact
-- Returns true if: admin OR contact owner OR (override mode: in contact_viewer) OR (inherit mode: can_view_company)
create or replace function public.can_view_contact(p_contact_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_company_id uuid;
  v_has_override boolean;
begin
  -- Admin can always view
  if public.is_admin() then
    return true;
  end if;

  -- Get company_id for this contact
  select ct.company_id into v_company_id
  from public.contact ct
  where ct.id = p_contact_id;

  if v_company_id is null then
    return false;
  end if;

  -- Contact owner can always view
  if exists (
    select 1 from public.contact ct
    where ct.id = p_contact_id and ct.owner_id = auth.uid()
  ) then
    return true;
  end if;

  -- Check if contact has override (any rows in contact_viewer)
  select exists(
    select 1 from public.contact_viewer ctv
    where ctv.contact_id = p_contact_id
  ) into v_has_override;

  if v_has_override then
    -- Override mode: must be in contact_viewer list
    return exists(
      select 1 from public.contact_viewer ctv
      where ctv.contact_id = p_contact_id
        and ctv.user_id = auth.uid()
    );
  end if;

  -- Inherit mode: use company visibility
  return public.can_view_company(v_company_id);
end;
$$;

-- =========================
-- 3) Enable RLS
-- =========================

alter table public.company_viewer enable row level security;
alter table public.contact_viewer enable row level security;

-- Ensure core tables have RLS enabled (safe if already enabled)
alter table public.company enable row level security;
alter table public.contact enable row level security;

-- =========================
-- 4) RLS Policies: company
-- =========================

drop policy if exists company_select_visible on public.company;
create policy company_select_visible
on public.company
for select
to authenticated
using (public.can_view_company(id));

drop policy if exists company_insert_owner_or_admin on public.company;
create policy company_insert_owner_or_admin
on public.company
for insert
to authenticated
with check (
  public.is_admin()
  or owner_id = auth.uid()
);

drop policy if exists company_update_owner_or_admin on public.company;
create policy company_update_owner_or_admin
on public.company
for update
to authenticated
using (public.is_admin() or owner_id = auth.uid())
with check (public.is_admin() or owner_id = auth.uid());

drop policy if exists company_delete_owner_or_admin on public.company;
create policy company_delete_owner_or_admin
on public.company
for delete
to authenticated
using (public.is_admin() or owner_id = auth.uid());

-- =========================
-- 5) RLS Policies: contact
-- =========================

drop policy if exists contact_select_visible on public.contact;
create policy contact_select_visible
on public.contact
for select
to authenticated
using (public.can_view_contact(id));

drop policy if exists contact_insert_owner_or_admin on public.contact;
create policy contact_insert_owner_or_admin
on public.contact
for insert
to authenticated
with check (
  public.is_admin()
  or owner_id = auth.uid()
);

drop policy if exists contact_update_owner_or_admin on public.contact;
create policy contact_update_owner_or_admin
on public.contact
for update
to authenticated
using (public.is_admin() or owner_id = auth.uid())
with check (public.is_admin() or owner_id = auth.uid());

drop policy if exists contact_delete_owner_or_admin on public.contact;
create policy contact_delete_owner_or_admin
on public.contact
for delete
to authenticated
using (public.is_admin() or owner_id = auth.uid());

-- =========================
-- 6) RLS Policies: company_viewer
-- =========================

drop policy if exists company_viewer_select_allowed on public.company_viewer;
create policy company_viewer_select_allowed
on public.company_viewer
for select
to authenticated
using (
  public.is_admin()
  or user_id = auth.uid()
  or exists (
    select 1 from public.company c
    where c.id = company_id and c.owner_id = auth.uid()
  )
);

drop policy if exists company_viewer_modify_owner_or_admin on public.company_viewer;
create policy company_viewer_modify_owner_or_admin
on public.company_viewer
for all
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.company c
    where c.id = company_id and c.owner_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or exists (
    select 1 from public.company c
    where c.id = company_id and c.owner_id = auth.uid()
  )
);

-- =========================
-- 7) RLS Policies: contact_viewer
-- =========================

drop policy if exists contact_viewer_select_allowed on public.contact_viewer;
create policy contact_viewer_select_allowed
on public.contact_viewer
for select
to authenticated
using (
  public.is_admin()
  or user_id = auth.uid()
  or exists (
    select 1
    from public.contact ct
    where ct.id = contact_id and ct.owner_id = auth.uid()
  )
  or exists (
    select 1
    from public.contact ct
    join public.company c on c.id = ct.company_id
    where ct.id = contact_id and c.owner_id = auth.uid()
  )
);

drop policy if exists contact_viewer_modify_owner_or_admin on public.contact_viewer;
create policy contact_viewer_modify_owner_or_admin
on public.contact_viewer
for all
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.contact ct
    where ct.id = contact_id and ct.owner_id = auth.uid()
  )
  or exists (
    select 1
    from public.contact ct
    join public.company c on c.id = ct.company_id
    where ct.id = contact_id and c.owner_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.contact ct
    where ct.id = contact_id and ct.owner_id = auth.uid()
  )
  or exists (
    select 1
    from public.contact ct
    join public.company c on c.id = ct.company_id
    where ct.id = contact_id and c.owner_id = auth.uid()
  )
);

-- =========================
-- 8) RPCs for Atomic Updates
-- =========================

-- Set company viewers (replaces all existing viewers)
create or replace function public.set_company_viewers(p_company_id uuid, p_user_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Check authorization: must be admin, data_entry (if owner), or company owner
  if not public.is_admin()
     and not (public.is_data_entry() and exists (select 1 from public.company c where c.id = p_company_id and c.owner_id = auth.uid()))
     and not exists (select 1 from public.company c where c.id = p_company_id and c.owner_id = auth.uid())
  then
    raise exception 'not authorized';
  end if;

  -- Delete existing viewers
  delete from public.company_viewer cv
  where cv.company_id = p_company_id;

  -- Insert new viewers
  if p_user_ids is not null and array_length(p_user_ids, 1) > 0 then
    insert into public.company_viewer(company_id, user_id, granted_by)
    select p_company_id, u, auth.uid()
    from unnest(p_user_ids) as u;
  end if;
end;
$$;

-- Set contact viewers (replaces all existing viewers, enables override mode)
create or replace function public.set_contact_viewers(p_contact_id uuid, p_user_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Check authorization: must be admin, data_entry (if owner), contact owner, or company owner
  if not public.is_admin()
     and not (public.is_data_entry() and exists (select 1 from public.contact ct where ct.id = p_contact_id and ct.owner_id = auth.uid()))
     and not exists (select 1 from public.contact ct where ct.id = p_contact_id and ct.owner_id = auth.uid())
     and not exists (
       select 1
       from public.contact ct
       join public.company c on c.id = ct.company_id
       where ct.id = p_contact_id and c.owner_id = auth.uid()
     )
  then
    raise exception 'not authorized';
  end if;

  -- Delete existing viewers
  delete from public.contact_viewer ctv
  where ctv.contact_id = p_contact_id;

  -- Insert new viewers
  if p_user_ids is not null and array_length(p_user_ids, 1) > 0 then
    insert into public.contact_viewer(contact_id, user_id, granted_by)
    select p_contact_id, u, auth.uid()
    from unnest(p_user_ids) as u;
  end if;
end;
$$;

-- Clear contact viewers (switches back to inherit mode)
create or replace function public.clear_contact_viewers(p_contact_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Check authorization: must be admin, data_entry (if owner), contact owner, or company owner
  if not public.is_admin()
     and not (public.is_data_entry() and exists (select 1 from public.contact ct where ct.id = p_contact_id and ct.owner_id = auth.uid()))
     and not exists (select 1 from public.contact ct where ct.id = p_contact_id and ct.owner_id = auth.uid())
     and not exists (
       select 1
       from public.contact ct
       join public.company c on c.id = ct.company_id
       where ct.id = p_contact_id and c.owner_id = auth.uid()
     )
  then
    raise exception 'not authorized';
  end if;

  -- Delete all viewers (switches to inherit mode)
  delete from public.contact_viewer ctv
  where ctv.contact_id = p_contact_id;
end;
$$;

-- Grant execute permissions
grant execute on function public.set_company_viewers(uuid, uuid[]) to authenticated;
grant execute on function public.set_contact_viewers(uuid, uuid[]) to authenticated;
grant execute on function public.clear_contact_viewers(uuid) to authenticated;

-- =========================
-- 9) Permissions
-- =========================

-- Lock down anon access
revoke all on public.company_viewer from anon;
revoke all on public.contact_viewer from anon;

-- Grant authenticated users access (RLS will enforce permissions)
grant select, insert, update, delete on public.company_viewer to authenticated;
grant select, insert, update, delete on public.contact_viewer to authenticated;
