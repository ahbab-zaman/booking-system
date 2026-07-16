-- Fix stack overflow caused by recursive RLS policy evaluation.
-- get_user_business_id() is called by RLS policies on the staff table,
-- but it also SELECTs from staff, triggering those same policies → infinite loop.
--
-- Fix: make it security definer so it bypasses RLS. This is safe because
-- the function is a narrow internal helper that only returns the business_id
-- for the currently authenticated user.

create or replace function public.get_user_business_id()
returns uuid
language sql
stable
security definer
as $$
  select business_id
  from public.staff
  where user_id = auth.uid()
  limit 1;
$$;
