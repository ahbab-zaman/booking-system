-- Backfill staff rows for business owners who created businesses
-- directly via the Supabase dashboard (SQL editor) bypassing the
-- onboarding flow, so they have no staff record.
--
-- The application looks up the user's business_id via the staff table
-- (matching get_user_business_id()), so every owner needs a staff row.

insert into public.staff (business_id, user_id, name, email, role, invite_status)
select
  b.id as business_id,
  b.owner_id as user_id,
  coalesce(au.raw_user_meta_data->>'full_name', au.email, 'Owner') as name,
  au.email as email,
  'owner' as role,
  'accepted' as invite_status
from public.businesses b
join auth.users au on au.id = b.owner_id
where not exists (
  select 1 from public.staff s
  where s.business_id = b.id and s.user_id = b.owner_id
);
