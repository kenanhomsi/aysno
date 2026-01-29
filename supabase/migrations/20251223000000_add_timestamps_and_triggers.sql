-- Migration: Add created_at/updated_at columns and triggers
-- Ensures company, contact, product, and quote tables have timestamps
-- and automatically maintain updated_at on updates

-- =========================
-- Helper Function: Set updated_at
-- =========================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================
-- Company Table
-- =========================

-- Add columns if they don't exist
alter table public.company
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- Backfill created_at for existing rows (if null, use a default)
update public.company
set created_at = now()
where created_at is null;

-- Backfill updated_at for existing rows
update public.company
set updated_at = coalesce(updated_at, created_at, now())
where updated_at is null;

-- Create trigger for updated_at
drop trigger if exists trg_company_updated_at on public.company;
create trigger trg_company_updated_at
before update on public.company
for each row
execute function public.set_updated_at();

-- =========================
-- Contact Table
-- =========================

alter table public.contact
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

update public.contact
set created_at = now()
where created_at is null;

update public.contact
set updated_at = coalesce(updated_at, created_at, now())
where updated_at is null;

drop trigger if exists trg_contact_updated_at on public.contact;
create trigger trg_contact_updated_at
before update on public.contact
for each row
execute function public.set_updated_at();

-- =========================
-- Product Table
-- =========================

alter table public.product
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

update public.product
set created_at = now()
where created_at is null;

update public.product
set updated_at = coalesce(updated_at, created_at, now())
where updated_at is null;

drop trigger if exists trg_product_updated_at on public.product;
create trigger trg_product_updated_at
before update on public.product
for each row
execute function public.set_updated_at();

-- =========================
-- Quote Table
-- =========================

alter table public.quote
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

update public.quote
set created_at = now()
where created_at is null;

update public.quote
set updated_at = coalesce(updated_at, created_at, now())
where updated_at is null;

drop trigger if exists trg_quote_updated_at on public.quote;
create trigger trg_quote_updated_at
before update on public.quote
for each row
execute function public.set_updated_at();

-- =========================
-- Indexes for better query performance
-- =========================

create index if not exists idx_company_created_at on public.company(created_at desc);
create index if not exists idx_company_updated_at on public.company(updated_at desc);
create index if not exists idx_contact_created_at on public.contact(created_at desc);
create index if not exists idx_contact_updated_at on public.contact(updated_at desc);
create index if not exists idx_product_created_at on public.product(created_at desc);
create index if not exists idx_product_updated_at on public.product(updated_at desc);
create index if not exists idx_quote_created_at on public.quote(created_at desc);
create index if not exists idx_quote_updated_at on public.quote(updated_at desc);

