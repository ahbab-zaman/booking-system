-- Slot Calculation Test Scenarios
-- Run this against your Supabase local or production DB after migration 00004
--
-- Usage:
--   1. Ensure you have test data (or create some with the seed section below)
--   2. Run: psql -f scripts/test-slot-calculation.sql
--   3. The test IDs below are placeholders — replace with your actual UUIDs

-- ========================================
-- Manual test queries
-- ========================================

-- Scenario 1: Basic — no bookings, no time-off, standard availability
-- Expected: slots at 9:00, 10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00
-- (assuming staff has Mon-Fri 9:00-17:00 availability, 60-min service)
-- select * from public.get_available_slots(
--   p_staff_id    => 'REPLACE_WITH_STAFF_UUID',
--   p_service_id  => 'REPLACE_WITH_SERVICE_UUID',
--   p_date        => '2026-07-20'::date  -- a Monday
-- );

-- Scenario 2: With an existing booking
-- Given: a booking at 10:00-11:00, 60-min service
-- Expected: 9:00, 11:00 blocked (overlaps), 12:00, 13:00, 14:00, 15:00, 16:00
-- (11:00 is blocked by the booking + buffer: booking 10:00-11:00, buffer to 11:10)
-- select * from public.get_available_slots(
--   p_staff_id    => 'REPLACE_WITH_STAFF_UUID',
--   p_service_id  => 'REPLACE_WITH_SERVICE_UUID',
--   p_date        => '2026-07-20'::date
-- );

-- Scenario 3: Full day blocked by time-off
-- Expected: empty result set
-- select * from public.get_available_slots(
--   p_staff_id    => 'REPLACE_WITH_STAFF_UUID',
--   p_service_id  => 'REPLACE_WITH_SERVICE_UUID',
--   p_date        => '2026-07-20'::date  -- add time_off covering this date first
-- );

-- Scenario 4: Future date with lead-time filtering
-- Expected: only slots after (now() + 1 hour)
-- select * from public.get_available_slots(
--   p_staff_id    => 'REPLACE_WITH_STAFF_UUID',
--   p_service_id  => 'REPLACE_WITH_SERVICE_UUID',
--   p_date        => '2026-07-20'::date
-- );

-- Scenario 5: Invalid staff_id
-- Expected: empty result set (no error)
-- select * from public.get_available_slots(
--   p_staff_id    => '00000000-0000-0000-0000-000000000000',
--   p_service_id  => 'REPLACE_WITH_SERVICE_UUID',
--   p_date        => '2026-07-20'::date
-- );

-- ========================================
-- Seed data setup (uncomment and adapt)
-- ========================================

-- Replace all UUIDs below with real values from your database.
-- Run the scenario tests one at a time after setting up each condition.

-- -- Get existing IDs for reference:
-- select id, name, slug from public.businesses;
-- select id, name, email from public.staff;
-- select id, name, duration_minutes from public.services;
-- select * from public.availability where staff_id = 'REPLACE_WITH_STAFF_UUID';

-- -- Scenario 2 setup: insert a test booking
-- insert into public.bookings (
--   business_id, staff_id, service_id,
--   customer_name, customer_email, start_time, end_time,
--   status, cancel_token
-- ) values (
--   (select business_id from public.staff where id = 'REPLACE_WITH_STAFF_UUID'),
--   'REPLACE_WITH_STAFF_UUID',
--   'REPLACE_WITH_SERVICE_UUID',
--   'Test Customer', 'test@example.com',
--   ('2026-07-20'::date + time '10:00') at time zone (select timezone from public.businesses limit 1),
--   ('2026-07-20'::date + time '11:00') at time zone (select timezone from public.businesses limit 1),
--   'confirmed',
--   'test-cancel-token-' || gen_random_uuid()::text
-- );

-- -- Scenario 3 setup: add a time-off block
-- insert into public.time_off (staff_id, date_start, date_end, reason)
-- values ('REPLACE_WITH_STAFF_UUID', '2026-07-20', '2026-07-20', 'Public holiday');

-- -- Clean up after test:
-- -- delete from public.bookings where customer_email = 'test@example.com';
-- -- delete from public.time_off where reason = 'Public holiday';
