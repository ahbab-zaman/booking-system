-- Fix the actual ambiguity source: `order by start_time` in the cursor subquery.
-- The unqualified `start_time` in ORDER BY is ambiguous because it could refer
-- to either the availability column or the function's output parameter.
-- Keeps the output column as `start_time` for frontend compatibility.

create or replace function public.get_available_slots(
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
  select s.business_id, b.timezone into v_business_id, v_timezone
  from public.staff s
  join public.businesses b on b.id = s.business_id
  where s.id = p_staff_id;
  if v_business_id is null then
    return;
  end if;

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

  if exists (
    select 1 from public.time_off
    where staff_id = p_staff_id
      and p_date >= date_start
      and p_date <= date_end
  ) then
    return;
  end if;

  for v_avail in
    select a.start_time, a.end_time
    from public.availability a
    where a.staff_id = p_staff_id and a.day_of_week = v_day_of_week
    order by a.start_time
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

-- Revert create_public_booking to use s.start_time since the output column
-- is back to being named start_time.
create or replace function public.create_public_booking(
  p_business_id uuid,
  p_staff_id uuid,
  p_service_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_start_time timestamptz,
  p_customer_phone text default null
) returns table(booking_id uuid, cancel_token text)
language plpgsql
security definer
as $$
declare
  v_duration int;
  v_end_time timestamptz;
  v_cancel_token text;
  v_booking_id uuid;
  v_start timestamptz;
  v_start_date date;
begin
  v_start := p_start_time;
  v_start_date := v_start::date;

  select duration_minutes into v_duration
  from public.services
  where id = p_service_id and business_id = p_business_id;

  if v_duration is null then
    raise exception 'Service not found for this business';
  end if;

  v_end_time := v_start + (v_duration || ' minutes')::interval;
  v_cancel_token := encode(gen_random_bytes(32), 'hex');

  if not exists (
    select 1 from public.get_available_slots(p_staff_id, p_service_id, v_start_date) s
    where s.start_time = v_start
  ) then
    raise exception 'This time slot is no longer available';
  end if;

  insert into public.bookings (
    business_id, staff_id, service_id,
    customer_name, customer_email, customer_phone,
    start_time, end_time, status, cancel_token
  ) values (
    p_business_id, p_staff_id, p_service_id,
    p_customer_name, p_customer_email, p_customer_phone,
    v_start, v_end_time, 'confirmed', v_cancel_token
  )
  returning id, cancel_token into v_booking_id, v_cancel_token;

  booking_id := v_booking_id;
  cancel_token := v_cancel_token;
  return next;
end;
$$;
