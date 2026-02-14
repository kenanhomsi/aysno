-- Migration: Invoices table (فواتير / مبيعات)
-- When a quote is accepted by the company (status = 'won'), a row is created here.
-- New tab in app shows quotes that were accepted by companies.

-- =========================
-- 1) Create invoice table
-- =========================

create table if not exists public.invoice (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quote(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(quote_id)
);

create index if not exists idx_invoice_quote_id on public.invoice(quote_id);
create index if not exists idx_invoice_created_at on public.invoice(created_at desc);

comment on table public.invoice is 'Invoices / sales: quotes accepted by the customer (status = won)';

-- =========================
-- 2) Trigger: create invoice when quote status becomes 'won'
-- =========================

create or replace function public.trg_quote_won_to_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'won' and (old.status is null or old.status <> 'won') then
    insert into public.invoice (quote_id)
    values (new.id)
    on conflict (quote_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_quote_won_to_invoice on public.quote;
create trigger trg_quote_won_to_invoice
  after update of status on public.quote
  for each row
  execute function public.trg_quote_won_to_invoice();

-- =========================
-- 3) Backfill: existing quotes with status 'won'
-- =========================

insert into public.invoice (quote_id)
select id from public.quote where status = 'won'
on conflict (quote_id) do nothing;

-- =========================
-- 4) RLS: same visibility as quote
-- =========================

alter table public.invoice enable row level security;

drop policy if exists invoice_select_visible on public.invoice;
create policy invoice_select_visible
on public.invoice
for select
to authenticated
using (
  exists (
    select 1 from public.quote q
    where q.id = invoice.quote_id
    and (
      public.is_admin()
      or public.can_view_company(q.company_id)
      or q.created_by = auth.uid()
    )
  )
);

-- No insert/update/delete from app for now (only trigger inserts)
-- If you need app to create invoice manually later, add insert policy
