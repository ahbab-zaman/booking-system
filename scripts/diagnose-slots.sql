-- Run this in Supabase Studio SQL Editor
-- Replace 'your-staff-id-here' with the actual staff UUIDs

-- 1. List all staff and their business timezone
select s.id as staff_id, s.name, s.role, s.invite_status, b.timezone, b.name as business_name
from public.staff s
join public.businesses b on b.id = s.business_id;

-- 2. List all services
select id, name, duration_minutes, business_id from public.services where active = true;

-- 3. List service_staff links
select ss.service_id, ss.staff_id, s.name as service_name, st.name as staff_name
from public.service_staff ss
join public.services s on s.id = ss.service_id
join public.staff st on st.id = ss.staff_id;

-- 4. List all availability rows
select a.id, a.staff_id, s.name as staff_name, a.day_of_week, a.start_time, a.end_time
from public.availability a
join public.staff s on s.id = a.staff_id
order by a.staff_id, a.day_of_week;
