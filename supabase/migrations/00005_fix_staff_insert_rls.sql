-- Fix staff insert RLS: owners creating their first staff row during onboarding
-- The existing policy relied on get_user_business_id() which requires an existing
-- staff row — a chicken-and-egg problem for first-time business creation.

drop policy if exists "owner_insert_staff" on public.staff;

create policy "owner_insert_staff"
  on public.staff
  for insert
  with check (
    business_id = public.get_user_business_id()
    or
    exists (
      select 1 from public.businesses
      where businesses.id = business_id
        and businesses.owner_id = auth.uid()
    )
  );
