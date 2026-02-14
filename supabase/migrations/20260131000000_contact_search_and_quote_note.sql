-- Migration: Contact search by company + contact name, Quote: remove category and add note
-- 1) Contact search: RPCs that search on both company name and contact name/email/phone
-- 2) Quote: drop category column (if exists), add note for admin "request changes" instructions

-- =========================
-- 1) Contact search by company name and contact name
-- =========================

-- Count contacts matching search text in company name OR contact fields
create or replace function public.search_contacts_count(
  p_search text default null,
  p_company_id uuid default null,
  p_from_date timestamptz default null,
  p_to_date timestamptz default null
)
returns bigint
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_count bigint;
  v_search text;
begin
  v_search := nullif(trim(lower(coalesce(p_search, ''))), '');
  
  select count(*) into v_count
  from public.contact c
  left join public.company co on co.id = c.company_id
  where (p_company_id is null or c.company_id = p_company_id)
    and (p_from_date is null or c.created_at >= p_from_date)
    and (p_to_date is null or c.created_at <= p_to_date)
    and (
      v_search is null
      or co.name ilike '%' || v_search || '%'
      or c.first_name ilike '%' || v_search || '%'
      or c.last_name ilike '%' || v_search || '%'
      or c.email ilike '%' || v_search || '%'
      or c.phone ilike '%' || v_search || '%'
      or c.mobile ilike '%' || v_search || '%'
      or c.whatsapp ilike '%' || v_search || '%'
    );
  
  return v_count;
end;
$$;

-- Paginated page of contacts matching search (company name or contact name/email/phone)
create or replace function public.search_contacts_page(
  p_search text default null,
  p_company_id uuid default null,
  p_from_date timestamptz default null,
  p_to_date timestamptz default null,
  p_offset bigint default 0,
  p_limit bigint default 100
)
returns setof public.contact
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_search text;
begin
  v_search := nullif(trim(lower(coalesce(p_search, ''))), '');
  
  return query
  select c.*
  from public.contact c
  left join public.company co on co.id = c.company_id
  where (p_company_id is null or c.company_id = p_company_id)
    and (p_from_date is null or c.created_at >= p_from_date)
    and (p_to_date is null or c.created_at <= p_to_date)
    and (
      v_search is null
      or co.name ilike '%' || v_search || '%'
      or c.first_name ilike '%' || v_search || '%'
      or c.last_name ilike '%' || v_search || '%'
      or c.email ilike '%' || v_search || '%'
      or c.phone ilike '%' || v_search || '%'
      or c.mobile ilike '%' || v_search || '%'
      or c.whatsapp ilike '%' || v_search || '%'
    )
  order by c.created_at desc
  offset greatest(0, p_offset)
  limit greatest(1, least(500, p_limit));
end;
$$;

grant execute on function public.search_contacts_count(text, uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.search_contacts_page(text, uuid, timestamptz, timestamptz, bigint, bigint) to authenticated;

-- =========================
-- 2) Quote: remove category, add note
-- =========================

alter table public.quote drop column if exists category;
alter table public.quote add column if not exists note text null;

comment on column public.quote.note is 'Admin instructions when status is changes_requested (what the user should do)';
