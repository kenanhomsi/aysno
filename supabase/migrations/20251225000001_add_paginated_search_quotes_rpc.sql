-- Migration: Add paginated RPC functions for server-side quote searching
-- Replaces the need to fetch all results and slice client-side
-- This prevents freezing when there are many quotes

-- Function to get the count of matching quotes
create or replace function public.search_quotes_count(
  p_search text default null,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns bigint
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_query text;
  v_count bigint;
begin
  -- Build dynamic query based on provided filters
  v_query := 'select count(*) from public.quote q';
  
  -- Join with company and contact if search is provided
  if p_search is not null and trim(p_search) != '' then
    v_query := v_query || ' left join public.company c on q.company_id = c.id';
    v_query := v_query || ' left join public.contact ct on q.contact_id = ct.id';
  end if;
  
  v_query := v_query || ' where 1=1';
  
  -- Apply search filter (case-insensitive)
  if p_search is not null and trim(p_search) != '' then
    v_query := v_query || format(' and (
      lower(c.name) like %L or
      lower(coalesce(ct.first_name, '''')) like %L or
      lower(coalesce(ct.last_name, '''')) like %L or
      lower(coalesce(ct.email, '''')) like %L or
      lower(coalesce(ct.phone, '''')) like %L or
      lower(coalesce(ct.mobile, '''')) like %L or
      lower(coalesce(ct.whatsapp, '''')) like %L or
      lower(coalesce(q.status, '''')) like %L or
      lower(coalesce(q.lost_reason, '''')) like %L
    )',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%'
    );
  end if;
  
  -- Apply date range filter on created_at
  if p_from is not null then
    v_query := v_query || format(' and q.created_at >= %L', p_from);
  end if;
  
  if p_to is not null then
    -- Add one day and subtract 1 second to include the entire end date
    v_query := v_query || format(' and q.created_at <= %L', p_to::date + interval '1 day' - interval '1 second');
  end if;
  
  execute v_query into v_count;
  return v_count;
end;
$$;

-- Function to get a paginated page of matching quotes
create or replace function public.search_quotes_page(
  p_search text default null,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_offset bigint default 0,
  p_limit bigint default 10
)
returns setof public.quote
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_query text;
begin
  -- Build dynamic query based on provided filters
  v_query := 'select q.* from public.quote q';
  
  -- Join with company and contact if search is provided
  if p_search is not null and trim(p_search) != '' then
    v_query := v_query || ' left join public.company c on q.company_id = c.id';
    v_query := v_query || ' left join public.contact ct on q.contact_id = ct.id';
  end if;
  
  v_query := v_query || ' where 1=1';
  
  -- Apply search filter (case-insensitive)
  if p_search is not null and trim(p_search) != '' then
    v_query := v_query || format(' and (
      lower(c.name) like %L or
      lower(coalesce(ct.first_name, '''')) like %L or
      lower(coalesce(ct.last_name, '''')) like %L or
      lower(coalesce(ct.email, '''')) like %L or
      lower(coalesce(ct.phone, '''')) like %L or
      lower(coalesce(ct.mobile, '''')) like %L or
      lower(coalesce(ct.whatsapp, '''')) like %L or
      lower(coalesce(q.status, '''')) like %L or
      lower(coalesce(q.lost_reason, '''')) like %L
    )',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%',
      '%' || lower(trim(p_search)) || '%'
    );
  end if;
  
  -- Apply date range filter on created_at
  if p_from is not null then
    v_query := v_query || format(' and q.created_at >= %L', p_from);
  end if;
  
  if p_to is not null then
    -- Add one day and subtract 1 second to include the entire end date
    v_query := v_query || format(' and q.created_at <= %L', p_to::date + interval '1 day' - interval '1 second');
  end if;
  
  v_query := v_query || format(' order by q.created_at desc limit %s offset %s', p_limit, p_offset);
  
  return query execute v_query;
end;
$$;

-- Grant execute permission to authenticated users
grant execute on function public.search_quotes_count(text, timestamptz, timestamptz) to authenticated;
grant execute on function public.search_quotes_page(text, timestamptz, timestamptz, bigint, bigint) to authenticated;
