-- Migration: Quote two-state workflow
-- State 1: Internal approval (draft -> sent for approval -> admin approves/rejects)
-- State 2: Target company outcome (user sets won/lost after quote is sent to customer)
-- Allow owner to set status to 'won' or 'lost' when quote is already 'approved'

-- Add policy so quote creator can set target outcome (won/lost) when quote is approved
drop policy if exists quote_update_owner_target_outcome on public.quote;
create policy quote_update_owner_target_outcome
on public.quote
for update
to authenticated
using (
  created_by = auth.uid()
  and status = 'approved'
)
with check (
  created_by = auth.uid()
  and status in ('won', 'lost')
);

-- Ensure status column accepts won/lost (no constraint change needed if status is text)
-- Optional: if you have a cleanup that sets invalid status to 'draft', ensure won/lost are not reset
-- (e.g. update quote set status = 'draft' where status not in (..., 'won', 'lost');)
