-- Security definer functions for the public booking page.
-- Anonymous customers use these to browse businesses, services, and staff
-- without needing RLS bypass on individual tables.

-- ========== Public Business Lookup ==========

create or replace function public.get_public_business(p_slug text)
returns table(
  id uuid,
  name text,
  slug text,
  logo_url text,
  description text,
  timezone text,
  branding_color text
)
language sql
stable
security definer
as $$
  select id, name, slug, logo_url, description, timezone, branding_color
  from public.businesses
  where slug = p_slug
  limit 1;
$$;

-- ========== Public Services for a Business ==========

create or replace function public.get_public_services(p_business_id uuid)
returns table(
  id uuid,
  name text,
  duration_minutes int,
  price numeric
)
language sql
stable
security definer
as $$
  select id, name, duration_minutes, price
  from public.services
  where business_id = p_business_id and active = true
  order by name;
$$;

-- ========== Public Staff for a Service ==========

create or replace function public.get_public_staff_for_service(p_service_id uuid)
returns table(
  id uuid,
  name text
)
language sql
stable
security definer
as $$
  select s.id, s.name
  from public.staff s
  join public.service_staff ss on ss.staff_id = s.id
  where ss.service_id = p_service_id
    and s.invite_status = 'accepted'
  order by s.name;
$$;

-- ========== Create Booking (from public page) ==========
-- Re-validates slot availability immediately before insert.
-- The unique index on (staff_id, start_time) for non-cancelled bookings
-- provides the final concurrency safety net.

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
  v_start_time timestamptz;
  v_start_date date;
begin
  v_start_time := p_start_time;
  v_start_date := v_start_time::date;

  -- Get service duration
  select duration_minutes into v_duration
  from public.services
  where id = p_service_id and business_id = p_business_id;

  if v_duration is null then
    raise exception 'Service not found for this business';
  end if;

  v_end_time := v_start_time + (v_duration || ' minutes')::interval;
  v_cancel_token := encode(gen_random_bytes(32), 'hex');

  -- Re-validate: confirm the slot is still available
  if not exists (
    select 1 from public.get_available_slots(p_staff_id, p_service_id, v_start_date) s
    where s.slot_start = v_start_time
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
    v_start_time, v_end_time, 'confirmed', v_cancel_token
  )
  returning id, cancel_token into v_booking_id, v_cancel_token;

  booking_id := v_booking_id;
  cancel_token := v_cancel_token;
  return next;
end;
$$;
