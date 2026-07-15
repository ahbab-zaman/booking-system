-- Bookings table + slot-availability calculation function

-- ========== Bookings ==========

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed', 'no_show')),
  cancel_token text not null unique,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint valid_booking_range check (start_time < end_time)
);

create index idx_bookings_business_id on public.bookings(business_id);
create index idx_bookings_staff_id on public.bookings(staff_id);
create index idx_bookings_start_time on public.bookings(start_time);

-- Double-booking prevention: unique constraint on staff + start for non-cancelled
create unique index idx_bookings_staff_start_active
  on public.bookings(staff_id, start_time)
  where status != 'cancelled';

alter table public.bookings enable row level security;

-- RLS: derive business_id from staff row

create policy "select_bookings"
  on public.bookings
  for select
  using (business_id = public.get_user_business_id());

create policy "insert_bookings"
  on public.bookings
  for insert
  with check (business_id = public.get_user_business_id());

create policy "update_bookings"
  on public.bookings
  for update
  using (business_id = public.get_user_business_id())
  with check (business_id = public.get_user_business_id());

create policy "delete_bookings"
  on public.bookings
  for delete
  using (business_id = public.get_user_business_id());

-- ========== Slot Calculation Function ==========

create function public.get_available_slots(
  p_staff_id uuid,
  p_service_id uuid,
  p_date date
) returns table(start_time timestamptz)
language plpgsql
stable
security definer
as $$
declare
  v_duration_minutes int;
  v_timezone text;
  v_business_id uuid;
  v_day_of_week int;
  v_now_utc timestamptz;
  v_min_start timestamptz;
  v_buffer interval := '10 minutes'::interval;
  v_duration_interval interval;
  v_avail record;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
begin
  -- Derive business_id and timezone from the staff member
  select s.business_id, b.timezone into v_business_id, v_timezone
  from public.staff s
  join public.businesses b on b.id = s.business_id
  where s.id = p_staff_id;
  if v_business_id is null then
    return;
  end if;

  -- Verify the service belongs to the same business
  select duration_minutes into v_duration_minutes
  from public.services
  where id = p_service_id and business_id = v_business_id;
  if v_duration_minutes is null then
    return;
  end if;

  v_day_of_week := extract(dow from p_date);
  v_now_utc := now();
  v_min_start := v_now_utc + interval '1 hour';
  v_duration_interval := (v_duration_minutes || ' minutes')::interval;

  -- Check if the date is fully blocked by time-off
  if exists (
    select 1 from public.time_off
    where staff_id = p_staff_id
      and p_date >= date_start
      and p_date <= date_end
  ) then
    return;
  end if;

  -- Iterate over each availability window for this day-of-week
  for v_avail in
    select start_time, end_time
    from public.availability
    where staff_id = p_staff_id and day_of_week = v_day_of_week
    order by start_time
  loop
    v_slot_start := greatest(
      (p_date + v_avail.start_time) at time zone v_timezone,
      v_min_start
    );
    v_slot_end := (p_date + v_avail.end_time) at time zone v_timezone;

    while v_slot_start + v_duration_interval <= v_slot_end loop
      if not exists (
        select 1 from public.bookings b
        where b.staff_id = p_staff_id
          and b.status != 'cancelled'
          and b.start_time < v_slot_start + v_duration_interval + v_buffer
          and b.end_time > v_slot_start - v_buffer
      ) then
        start_time := v_slot_start;
        return next;
      end if;
      v_slot_start := v_slot_start + v_duration_interval;
    end loop;
  end loop;
end;
$$;
