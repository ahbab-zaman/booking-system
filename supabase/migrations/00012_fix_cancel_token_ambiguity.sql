-- Fix ambiguous cancel_token in RETURNING clause.
-- The output parameter name clashes with the bookings column.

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
  returning id, bookings.cancel_token into v_booking_id, v_cancel_token;

  booking_id := v_booking_id;
  cancel_token := v_cancel_token;
  return next;
end;
$$;
