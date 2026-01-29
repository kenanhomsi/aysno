-- Migration: Quote Approval Workflow
-- Adds approval workflow where quotes created by non-approvers start in pending_approval
-- Approvers (admin/super-admin or users with can_approve_quotes=true) can approve/reject/request changes
-- Includes RLS policies to enforce approval permissions

-- =========================
-- 1) Add can_approve_quotes to app_user
-- =========================

alter table public.app_user
add column if not exists can_approve_quotes boolean not null default false;

-- Set can_approve_quotes = true for existing admin/super-admin users
update public.app_user
set can_approve_quotes = true
where role in ('admin', 'super-admin');

-- =========================
-- 2) Add reviewer metadata to quote table
-- =========================

alter table public.quote
add column if not exists reviewed_by uuid null references public.app_user(id) on delete set null,
add column if not exists reviewed_at timestamptz null,
add column if not exists review_comment text null;

-- Create index for better query performance
create index if not exists idx_quote_reviewed_by on public.quote(reviewed_by);

-- =========================
-- 3) Helper Function: Check if user can approve quotes
-- =========================

create or replace function public.can_approve_quotes()
returns boolean
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_role text;
  v_can_approve boolean;
begin
  -- Check if user is admin/super-admin
  select au.role, coalesce(au.can_approve_quotes, false) into v_role, v_can_approve
  from public.app_user au
  where au.id = auth.uid();
  
  -- Return true if admin/super-admin OR can_approve_quotes is true
  return coalesce(v_role in ('admin', 'super-admin'), false) or coalesce(v_can_approve, false);
end;
$$;

-- =========================
-- 4) Enable RLS on quote table
-- =========================

alter table public.quote enable row level security;

-- =========================
-- 5) RLS Policies: quote SELECT
-- =========================

-- Drop existing policies if they exist
drop policy if exists quote_select_visible on public.quote;

-- Users can read quotes for companies they can view
create policy quote_select_visible
on public.quote
for select
to authenticated
using (
  public.is_admin()
  or public.can_view_company(company_id)
  or created_by = auth.uid()
);

-- =========================
-- 6) RLS Policies: quote INSERT
-- =========================

drop policy if exists quote_insert_authenticated on public.quote;

-- Authenticated users can insert quotes for companies they can view
-- Must set created_by = auth.uid()
create policy quote_insert_authenticated
on public.quote
for insert
to authenticated
with check (
  (public.is_admin() or public.can_view_company(company_id))
  and created_by = auth.uid()
);

-- =========================
-- 7) RLS Policies: quote UPDATE
-- =========================

drop policy if exists quote_update_owner on public.quote;
drop policy if exists quote_update_approver on public.quote;

-- Policy 1: Quote creator can update their own quotes
-- BUT cannot set status to approver-only states (approved, rejected, changes_requested)
-- AND cannot set reviewed_by/reviewed_at/review_comment
-- Note: We allow status changes only if the new status is not an approver-only state
create policy quote_update_owner
on public.quote
for update
to authenticated
using (created_by = auth.uid())
with check (
  created_by = auth.uid()
  -- Cannot set status to approver-only states
  and status not in ('approved', 'rejected', 'changes_requested')
  -- Cannot set reviewer fields
  and reviewed_by is null
  and reviewed_at is null
  and review_comment is null
);

-- Policy 2: Approvers can update quotes to set approval status and reviewer metadata
create policy quote_update_approver
on public.quote
for update
to authenticated
using (public.can_approve_quotes())
with check (
  public.can_approve_quotes()
  -- Approvers can set status to approved/rejected/changes_requested
  -- and can set reviewer metadata
);

-- =========================
-- 8) RLS Policies: quote DELETE
-- =========================

drop policy if exists quote_delete_owner_or_admin on public.quote;

-- Only quote creator or admin can delete quotes
create policy quote_delete_owner_or_admin
on public.quote
for delete
to authenticated
using (
  public.is_admin()
  or created_by = auth.uid()
);

-- =========================
-- 9) Grant permissions
-- =========================

grant execute on function public.can_approve_quotes() to authenticated;

-- =========================
-- 10) Update existing quotes: set default status for quotes without status
-- =========================

-- Set status to 'draft' for any quotes that have null or invalid status
update public.quote
set status = 'draft'
where status is null or status not in ('draft', 'sent', 'pending_approval', 'changes_requested', 'approved', 'rejected');
