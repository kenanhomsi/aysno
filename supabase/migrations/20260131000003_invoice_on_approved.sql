-- Migration: Create invoice when quote is 'approved' (admin) OR 'won' (customer)
-- So admin-approved quotes and customer-accepted quotes both appear in Invoices.

-- =========================
-- 1) Trigger: create invoice when quote status becomes 'approved' or 'won'
-- =========================

create or replace function public.trg_quote_won_to_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('approved', 'won') and (old.status is null or old.status not in ('approved', 'won')) then
    insert into public.invoice (quote_id)
    values (new.id)
    on conflict (quote_id) do nothing;
  end if;
  return new;
end;
$$;

-- Trigger already exists from 20260131000002; function is replaced above

-- =========================
-- 2) Backfill: existing quotes with status 'approved' or 'won'
-- =========================

insert into public.invoice (quote_id)
select id from public.quote where status in ('approved', 'won')
on conflict (quote_id) do nothing;
