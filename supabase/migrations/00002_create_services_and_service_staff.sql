-- Services and service_staff tables

-- Services
create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price numeric not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Join: which staff can perform which service
create table public.service_staff (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  unique (service_id, staff_id)
);

-- Indexes
create index idx_services_business_id on public.services(business_id);
create index idx_service_staff_service_id on public.service_staff(service_id);
create index idx_service_staff_staff_id on public.service_staff(staff_id);

-- Enable RLS
alter table public.services enable row level security;
alter table public.service_staff enable row level security;

-- ========== Services RLS ==========

create policy "select_services"
  on public.services
  for select
  using (business_id = public.get_user_business_id());

create policy "insert_services"
  on public.services
  for insert
  with check (business_id = public.get_user_business_id());

create policy "update_services"
  on public.services
  for update
  using (business_id = public.get_user_business_id())
  with check (business_id = public.get_user_business_id());

create policy "delete_services"
  on public.services
  for delete
  using (business_id = public.get_user_business_id());

-- ========== Service_Staff RLS ==========

-- Derive business_id by joining through the service
create policy "select_service_staff"
  on public.service_staff
  for select
  using (
    exists (
      select 1 from public.services
      where services.id = service_staff.service_id
        and services.business_id = public.get_user_business_id()
    )
  );

create policy "insert_service_staff"
  on public.service_staff
  for insert
  with check (
    exists (
      select 1 from public.services
      where services.id = service_staff.service_id
        and services.business_id = public.get_user_business_id()
    )
  );

create policy "update_service_staff"
  on public.service_staff
  for update
  using (
    exists (
      select 1 from public.services
      where services.id = service_staff.service_id
        and services.business_id = public.get_user_business_id()
    )
  )
  with check (
    exists (
      select 1 from public.services
      where services.id = service_staff.service_id
        and services.business_id = public.get_user_business_id()
    )
  );

create policy "delete_service_staff"
  on public.service_staff
  for delete
  using (
    exists (
      select 1 from public.services
      where services.id = service_staff.service_id
        and services.business_id = public.get_user_business_id()
    )
  );
