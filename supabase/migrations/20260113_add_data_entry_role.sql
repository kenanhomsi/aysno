-- Migration: Add data_entry role to app_user role constraint
-- Updates the check constraint to allow 'data_entry' as a valid role
-- Also adds RLS policy to allow all authenticated users to read app_user table

-- Drop the existing constraint if it exists
alter table public.app_user
drop constraint if exists app_user_role_check;

-- Add the new constraint with data_entry included
alter table public.app_user
add constraint app_user_role_check
check (role in ('super-admin', 'admin', 'manager', 'sales_rep', 'data_entry'));

-- Enable RLS on app_user if not already enabled
alter table public.app_user enable row level security;

-- Drop existing select policy if exists
drop policy if exists app_user_select_authenticated on public.app_user;

-- Allow all authenticated users to read app_user (needed for user selection in visibility modals)
create policy app_user_select_authenticated
on public.app_user
for select
to authenticated
using (true);
