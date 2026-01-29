-- Audit Log System
-- Records all database mutations (insert/update/delete) for admin review
-- Intended for Supabase SQL editor / Supabase CLI migrations.

-- =========================
-- Table: audit_log
-- =========================

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_user_id uuid null references public.app_user(id) on delete set null,
  action text not null, -- e.g., 'company.insert', 'contact.update', 'quote.delete'
  table_name text not null,
  entity_id uuid null,
  company_id uuid null references public.company(id) on delete set null,
  old_row jsonb null,
  new_row jsonb null,
  meta jsonb not null default '{}'::jsonb,
  source text not null default 'db_trigger' -- 'db_trigger' or 'client_auth'
);

-- Indexes for common queries
create index if not exists audit_log_created_at_idx on public.audit_log (created_at desc);
create index if not exists audit_log_actor_idx on public.audit_log (actor_user_id, created_at desc);
create index if not exists audit_log_table_action_idx on public.audit_log (table_name, action, created_at desc);
create index if not exists audit_log_entity_idx on public.audit_log (table_name, entity_id, created_at desc);
create index if not exists audit_log_company_idx on public.audit_log (company_id, created_at desc);

-- =========================
-- Helper Functions
-- =========================

-- Check if current user is admin or super-admin
create or replace function public.is_admin()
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
  
  return coalesce(v_role in ('admin', 'super-admin'), false);
end;
$$;

-- Get actor user ID (from auth.uid())
create or replace function public._audit_log_actor()
returns uuid
language sql
stable
as $$
  select auth.uid()
$$;

-- Extract company_id from various entity types
create or replace function public._audit_log_company_id(
  p_table_name text,
  p_entity_id uuid,
  p_row_data jsonb
)
returns uuid
language plpgsql
stable
as $$
declare
  v_company_id uuid;
begin
  -- Direct company_id field
  if p_row_data ? 'company_id' and p_row_data->>'company_id' is not null then
    return (p_row_data->>'company_id')::uuid;
  end if;
  
  -- For quote: get from quote table
  if p_table_name = 'quote' and p_entity_id is not null then
    select q.company_id into v_company_id
    from public.quote q
    where q.id = p_entity_id;
    return v_company_id;
  end if;
  
  -- For contact: get from contact table
  if p_table_name = 'contact' and p_entity_id is not null then
    select c.company_id into v_company_id
    from public.contact c
    where c.id = p_entity_id;
    return v_company_id;
  end if;
  
  -- For opportunity: get from opportunity table
  if p_table_name = 'opportunity' and p_entity_id is not null then
    select o.company_id into v_company_id
    from public.opportunity o
    where o.id = p_entity_id;
    return v_company_id;
  end if;
  
  -- For activity: get from activity table
  if p_table_name = 'activity' and p_entity_id is not null then
    select a.company_id into v_company_id
    from public.activity a
    where a.id = p_entity_id;
    return v_company_id;
  end if;
  
  return null;
end;
$$;

-- Generic trigger function for audit logging
create or replace function public._audit_log_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_entity_id uuid;
  v_company_id uuid;
  v_old_row jsonb;
  v_new_row jsonb;
  v_meta jsonb;
begin
  -- Determine action type
  if tg_op = 'INSERT' then
    v_action := tg_table_name || '.insert';
    v_entity_id := (new.id)::uuid;
    v_new_row := to_jsonb(new);
    v_old_row := null;
  elsif tg_op = 'UPDATE' then
    v_action := tg_table_name || '.update';
    v_entity_id := (new.id)::uuid;
    v_new_row := to_jsonb(new);
    v_old_row := to_jsonb(old);
  elsif tg_op = 'DELETE' then
    v_action := tg_table_name || '.delete';
    v_entity_id := (old.id)::uuid;
    v_new_row := null;
    v_old_row := to_jsonb(old);
  else
    return coalesce(new, old);
  end if;
  
  -- Extract company_id
  if tg_op = 'DELETE' then
    v_company_id := public._audit_log_company_id(tg_table_name, v_entity_id, v_old_row);
  else
    v_company_id := public._audit_log_company_id(tg_table_name, v_entity_id, v_new_row);
  end if;
  
  -- Build meta (e.g., changed columns for updates)
  v_meta := '{}'::jsonb;
  if tg_op = 'UPDATE' then
    -- Note: This is a simplified version. For detailed change tracking,
    -- you could compare old and new and list only changed columns.
    v_meta := jsonb_build_object('operation', 'update');
  end if;
  
  -- Insert audit log entry
  insert into public.audit_log (
    actor_user_id,
    action,
    table_name,
    entity_id,
    company_id,
    old_row,
    new_row,
    meta,
    source
  )
  values (
    public._audit_log_actor(),
    v_action,
    tg_table_name,
    v_entity_id,
    v_company_id,
    v_old_row,
    v_new_row,
    v_meta,
    'db_trigger'
  );
  
  return coalesce(new, old);
end;
$$;

-- =========================
-- RLS Policies
-- =========================

alter table public.audit_log enable row level security;

-- Only admin/super-admin can read audit logs
drop policy if exists "audit_log_select_admin_only" on public.audit_log;
create policy "audit_log_select_admin_only"
on public.audit_log
for select
to authenticated
using (public.is_admin());

-- Deny all client-side writes (only triggers can write)
revoke all on public.audit_log from anon;
revoke insert, update, delete on public.audit_log from authenticated;

-- Grant select to authenticated (RLS will enforce admin-only)
grant select on public.audit_log to authenticated;

-- =========================
-- Triggers on Core Tables
-- =========================

-- Company
drop trigger if exists trg_company_audit_log on public.company;
create trigger trg_company_audit_log
after insert or update or delete on public.company
for each row
execute function public._audit_log_trigger();

-- Contact
drop trigger if exists trg_contact_audit_log on public.contact;
create trigger trg_contact_audit_log
after insert or update or delete on public.contact
for each row
execute function public._audit_log_trigger();

-- Opportunity
drop trigger if exists trg_opportunity_audit_log on public.opportunity;
create trigger trg_opportunity_audit_log
after insert or update or delete on public.opportunity
for each row
execute function public._audit_log_trigger();

-- Quote
drop trigger if exists trg_quote_audit_log on public.quote;
create trigger trg_quote_audit_log
after insert or update or delete on public.quote
for each row
execute function public._audit_log_trigger();

-- Quote Item
drop trigger if exists trg_quote_item_audit_log on public.quote_item;
create trigger trg_quote_item_audit_log
after insert or update or delete on public.quote_item
for each row
execute function public._audit_log_trigger();

-- Activity
drop trigger if exists trg_activity_audit_log on public.activity;
create trigger trg_activity_audit_log
after insert or update or delete on public.activity
for each row
execute function public._audit_log_trigger();

-- Product
drop trigger if exists trg_product_audit_log on public.product;
create trigger trg_product_audit_log
after insert or update or delete on public.product
for each row
execute function public._audit_log_trigger();

-- Attachment
drop trigger if exists trg_attachment_audit_log on public.attachment;
create trigger trg_attachment_audit_log
after insert or update or delete on public.attachment
for each row
execute function public._audit_log_trigger();

-- =========================
-- RPC for Client-Side Auth Events (Optional)
-- =========================

-- Function to log auth events from client (login/logout)
create or replace function public.log_auth_event(
  p_action text,
  p_meta jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.audit_log (
    actor_user_id,
    action,
    table_name,
    entity_id,
    company_id,
    old_row,
    new_row,
    meta,
    source
  )
  values (
    public._audit_log_actor(),
    p_action, -- e.g., 'auth.login' or 'auth.logout'
    'auth',
    null,
    null,
    null,
    null,
    p_meta,
    'client_auth'
  )
  returning id into v_id;
  
  return v_id;
end;
$$;

grant execute on function public.log_auth_event(text, jsonb) to authenticated;

