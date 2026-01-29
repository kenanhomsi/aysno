-- Migration: Fix Notification System - Role-Based Notifications
-- This migration fixes the issue where notifications were being sent to ALL users
-- Now notifications are only sent to relevant users based on role hierarchy and visibility

-- =========================
-- 1) Drop any existing notification triggers/functions that send to all users
-- =========================

-- Drop any existing triggers that might create notifications for all users
drop trigger if exists trg_activity_event_notifications on public.activity_event;
drop trigger if exists trg_quote_notifications on public.quote;
drop trigger if exists trg_quote_status_notifications on public.quote;
drop trigger if exists trg_activity_event_create_notifications on public.activity_event;

-- Drop any existing functions that create notifications for all users
drop function if exists public.create_notifications_for_all_users(text, text, text, jsonb);
drop function if exists public.notify_all_users(text, text, text, jsonb);
drop function if exists public.get_notification_recipients(uuid, uuid, text, uuid);
drop function if exists public.create_notifications_for_event(uuid, text, text, uuid, uuid, uuid, text, text, jsonb);
drop function if exists public.trg_activity_event_create_notifications();

-- =========================
-- 1.5) Ensure notification table has dedupe_key unique constraint
-- =========================

-- Add unique constraint on dedupe_key if it doesn't exist
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notification_dedupe_key_key'
  ) then
    alter table public.notification
    add constraint notification_dedupe_key_key unique (dedupe_key);
  end if;
end $$;

-- =========================
-- 2) Helper Function: Get users who should receive notifications
-- =========================

-- Function to get users who should receive notifications for a company-related event
-- Returns users who:
-- 1. Can view the company (based on visibility rules)
-- 2. Are NOT the actor (don't notify the person who did the action)
-- 3. Are in the role hierarchy (if hierarchy is implemented later)
create or replace function public.get_notification_recipients(
  p_company_id uuid,
  p_actor_user_id uuid,
  p_entity_type text default null,
  p_entity_id uuid default null
)
returns table (user_id uuid)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  -- If no company_id, return empty (no notifications)
  if p_company_id is null then
    return;
  end if;

  -- Return users who can view the company and are not the actor
  return query
  select distinct au.id
  from public.app_user au
  where au.id != coalesce(p_actor_user_id, '00000000-0000-0000-0000-000000000000'::uuid)  -- Don't notify the actor
    and (
      -- Super-admin and admin can see everything, so they get notified
      au.role in ('super-admin', 'admin')
      or exists (
        -- User is owner of the company
        select 1
        from public.company c
        where c.id = p_company_id
          and c.owner_id = au.id
      )
      or exists (
        -- User is in company_viewer list
        select 1
        from public.company_viewer cv
        where cv.company_id = p_company_id
          and cv.user_id = au.id
      )
      -- For contacts: also check contact_viewer
      or (
        p_entity_type = 'contact'
        and p_entity_id is not null
        and exists (
          select 1
          from public.contact_viewer cv
          where cv.contact_id = p_entity_id
            and cv.user_id = au.id
        )
      )
    );
end;
$$;

-- =========================
-- 3) Function: Create notifications for relevant users only
-- =========================

-- Function to create notifications for relevant users based on company visibility
create or replace function public.create_notifications_for_event(
  p_event_id uuid,
  p_event_type text,
  p_entity_type text,
  p_entity_id uuid,
  p_company_id uuid,
  p_actor_user_id uuid,
  p_title text,
  p_body text,
  p_data jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipient record;
  v_dedupe_key text;
begin
  -- Get actor's name for the notification body
  declare
    v_actor_name text;
  begin
    select coalesce(au.full_name, 'Unknown') into v_actor_name
    from public.app_user au
    where au.id = p_actor_user_id;
    
    -- Update body to include actor name if not already included
    if p_body not like '%by ' || v_actor_name || '%' then
      p_body := p_body || ' by ' || v_actor_name;
    end if;
  end;

  -- Create notifications only for users who can view the company
  for v_recipient in
    select user_id
    from public.get_notification_recipients(p_company_id, p_actor_user_id, p_entity_type, p_entity_id)
  loop
    -- Create dedupe key to prevent duplicate notifications
    v_dedupe_key := p_event_type || ':' || p_entity_type || ':' || p_entity_id || ':' || v_recipient.user_id::text;
    
    -- Insert notification (ignore if duplicate based on dedupe_key)
    insert into public.notification (
      user_id,
      event_id,
      type,
      title,
      body,
      data,
      dedupe_key,
      created_at
    )
    values (
      v_recipient.user_id,
      p_event_id,
      p_event_type,
      p_title,
      p_body,
      p_data,
      v_dedupe_key,
      now()
    )
    on conflict (dedupe_key) do nothing;  -- Prevent duplicates
  end loop;
end;
$$;

-- =========================
-- 4) Trigger: Create notifications when activity_event is created
-- =========================

-- Trigger function that creates notifications from activity_event
create or replace function public.trg_activity_event_create_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only create notifications if this is a quote-related event
  if new.entity_type = 'quote' and new.event_type in ('quote.created', 'quote.sent', 'quote.updated') then
    -- Get company_id from the quote
    declare
      v_company_id uuid;
    begin
      select q.company_id into v_company_id
      from public.quote q
      where q.id = (new.entity_id)::uuid;
      
      -- Create notifications for relevant users
      perform public.create_notifications_for_event(
        new.id,
        new.event_type,
        new.entity_type,
        (new.entity_id)::uuid,
        v_company_id,
        new.actor_user_id,
        new.title,
        coalesce(new.body, ''),
        new.data
      );
    end;
  end if;
  
  return new;
end;
$$;

-- Create trigger on activity_event
create trigger trg_activity_event_create_notifications
after insert on public.activity_event
for each row
execute function public.trg_activity_event_create_notifications();

-- =========================
-- 5) Grant permissions
-- =========================

grant execute on function public.get_notification_recipients(uuid, uuid, text, uuid) to authenticated;
grant execute on function public.create_notifications_for_event(uuid, text, text, uuid, uuid, uuid, text, text, jsonb) to authenticated;

-- =========================
-- 6) Clean up: Remove any notifications that were incorrectly created for all users
-- =========================

-- Optional: You can uncomment this to clean up existing incorrect notifications
-- This will delete notifications that don't have a proper company_id association
-- DELETE FROM public.notification 
-- WHERE id IN (
--   SELECT n.id
--   FROM public.notification n
--   LEFT JOIN public.activity_event ae ON n.event_id = ae.id
--   LEFT JOIN public.quote q ON ae.entity_id::uuid = q.id
--   WHERE n.user_id NOT IN (
--     SELECT user_id 
--     FROM public.get_notification_recipients(q.company_id, ae.actor_user_id, ae.entity_type, ae.entity_id::uuid)
--   )
--   AND n.created_at > now() - interval '7 days'  -- Only delete recent ones
-- );
