-- Migration: Row Level Security for quote_item
-- Allows users who can view/edit a quote to select/insert/update/delete its items.
-- Fixes "new row violates row-level security policy" when adding or editing quote items.

-- Enable RLS on quote_item (no-op if already enabled)
alter table public.quote_item enable row level security;

-- SELECT: same visibility as quote (admin, can_view_company, or quote creator)
drop policy if exists quote_item_select_visible on public.quote_item;
create policy quote_item_select_visible
on public.quote_item
for select
to authenticated
using (
  exists (
    select 1 from public.quote q
    where q.id = quote_item.quote_id
    and (
      public.is_admin()
      or public.can_view_company(q.company_id)
      or q.created_by = auth.uid()
    )
  )
);

-- INSERT: only if user can update the quote (creator when draft/pending, or approver)
drop policy if exists quote_item_insert_owner_or_approver on public.quote_item;
create policy quote_item_insert_owner_or_approver
on public.quote_item
for insert
to authenticated
with check (
  exists (
    select 1 from public.quote q
    where q.id = quote_item.quote_id
    and (
      (q.created_by = auth.uid() and q.status not in ('approved', 'rejected', 'changes_requested'))
      or public.can_approve_quotes()
      or public.is_admin()
    )
  )
);

-- UPDATE: same as insert
drop policy if exists quote_item_update_owner_or_approver on public.quote_item;
create policy quote_item_update_owner_or_approver
on public.quote_item
for update
to authenticated
using (
  exists (
    select 1 from public.quote q
    where q.id = quote_item.quote_id
    and (
      (q.created_by = auth.uid() and q.status not in ('approved', 'rejected', 'changes_requested'))
      or public.can_approve_quotes()
      or public.is_admin()
    )
  )
)
with check (
  exists (
    select 1 from public.quote q
    where q.id = quote_item.quote_id
    and (
      (q.created_by = auth.uid() and q.status not in ('approved', 'rejected', 'changes_requested'))
      or public.can_approve_quotes()
      or public.is_admin()
    )
  )
);

-- DELETE: same as insert
drop policy if exists quote_item_delete_owner_or_approver on public.quote_item;
create policy quote_item_delete_owner_or_approver
on public.quote_item
for delete
to authenticated
using (
  exists (
    select 1 from public.quote q
    where q.id = quote_item.quote_id
    and (
      (q.created_by = auth.uid() and q.status not in ('approved', 'rejected', 'changes_requested'))
      or public.can_approve_quotes()
      or public.is_admin()
    )
  )
);
