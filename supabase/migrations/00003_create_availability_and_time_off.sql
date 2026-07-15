-- Availability (recurring weekly template) and time-off tables

-- Recurring weekly availability — interpreted in the business's timezone
create table public.availability (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  constraint valid_time_range check (start_time < end_time)
);

-- Time-off blocks (date ranges, not recurring)
create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(id) on delete cascade,
  date_start date not null,
  date_end date not null,
  reason text,
  constraint valid_date_range check (date_start <= date_end)
);

-- Indexes
create index idx_availability_staff_id on public.availability(staff_id);
create index idx_time_off_staff_id on public.time_off(staff_id);

-- Enable RLS
alter table public.availability enable row level security;
alter table public.time_off enable row level security;

-- RLS derives business_id from the staff member's staff row
-- The caller's business_id must match the staff member's business_id

-- ========== Availability RLS ==========

create policy "select_availability"
  on public.availability
  for select
  using (
    exists (
      select 1 from public.staff
      where staff.id = availability.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "insert_availability"
  on public.availability
  for insert
  with check (
    exists (
      select 1 from public.staff
      where staff.id = availability.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "update_availability"
  on public.availability
  for update
  using (
    exists (
      select 1 from public.staff
      where staff.id = availability.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  )
  with check (
    exists (
      select 1 from public.staff
      where staff.id = availability.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "delete_availability"
  on public.availability
  for delete
  using (
    exists (
      select 1 from public.staff
      where staff.id = availability.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

-- ========== Time Off RLS ==========

create policy "select_time_off"
  on public.time_off
  for select
  using (
    exists (
      select 1 from public.staff
      where staff.id = time_off.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "insert_time_off"
  on public.time_off
  for insert
  with check (
    exists (
      select 1 from public.staff
      where staff.id = time_off.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "update_time_off"
  on public.time_off
  for update
  using (
    exists (
      select 1 from public.staff
      where staff.id = time_off.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  )
  with check (
    exists (
      select 1 from public.staff
      where staff.id = time_off.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );

create policy "delete_time_off"
  on public.time_off
  for delete
  using (
    exists (
      select 1 from public.staff
      where staff.id = time_off.staff_id
        and staff.business_id = public.get_user_business_id()
    )
  );
