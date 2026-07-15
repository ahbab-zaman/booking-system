-- Creating businesses and staff tables for tenant isolation + RLS

-- Businesses
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  logo_url text,
  description text,
  timezone text not null,
  branding_color text,
  subscription_status text not null default 'none',
  plan_tier text not null default 'free',
  created_at timestamptz not null default now()
);

-- Staff
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  role text not null check (role in ('owner', 'staff')),
  invite_status text not null default 'accepted' check (invite_status in ('pending', 'accepted')),
  invite_token text,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Indexes
create index idx_staff_business_id on public.staff(business_id);
create index idx_staff_user_id on public.staff(user_id);
create index idx_businesses_slug on public.businesses(slug);

-- Enable RLS
alter table public.businesses enable row level security;
alter table public.staff enable row level security;

-- Reusable helper: get the caller's business_id from their staff row
create function public.get_user_business_id()
returns uuid
language sql
stable
as $$
  select business_id
  from public.staff
  where user_id = auth.uid()
  limit 1;
$$;

-- Slug availability check (bypasses RLS via security definer)
create function public.is_slug_available(slug text)
returns boolean
language sql
stable
security definer
as $$
  select not exists (select 1 from public.businesses where businesses.slug = is_slug_available.slug);
$$;

-- ========== Businesses RLS ==========

-- Owner can see their own business
create policy "owner_select_own_business"
  on public.businesses
  for select
  using (owner_id = auth.uid());

-- Owner can insert a business (they become the owner)
create policy "owner_insert_own_business"
  on public.businesses
  for insert
  with check (owner_id = auth.uid());

-- Owner can update their own business
create policy "owner_update_own_business"
  on public.businesses
  for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Owner can delete their own business
create policy "owner_delete_own_business"
  on public.businesses
  for delete
  using (owner_id = auth.uid());

-- ========== Staff RLS ==========

-- Owner can see all staff in their business; staff can see their own row
create policy "select_staff"
  on public.staff
  for select
  using (
    business_id = public.get_user_business_id()
    or user_id = auth.uid()
  );

-- Owner can invite / add staff
create policy "owner_insert_staff"
  on public.staff
  for insert
  with check (business_id = public.get_user_business_id());

-- Owner can update staff in their business
create policy "owner_update_staff"
  on public.staff
  for update
  using (business_id = public.get_user_business_id())
  with check (business_id = public.get_user_business_id());

-- Owner can remove staff
create policy "owner_delete_staff"
  on public.staff
  for delete
  using (business_id = public.get_user_business_id());

-- Storage bucket for business logos
insert into storage.buckets (id, name, public)
values ('business-logos', 'business-logos', true)
on conflict (id) do nothing;

-- Authenticated users can upload to business-logos
create policy "authenticated_upload_business_logos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'business-logos');

-- Public read for business logos
create policy "public_read_business_logos"
  on storage.objects
  for select
  to public
  using (bucket_id = 'business-logos');
