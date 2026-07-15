# Memory — 2.1 Availability Schema & Settings UI

Last updated: 2026-07-15

## What was built

- `supabase/migrations/00003_create_availability_and_time_off.sql` — `availability` (staff_id, day_of_week, start_time, end_time with valid_time_range check) and `time_off` (staff_id, date_start, date_end with valid_date_range check) tables. RLS derives business_id through the `staff` table. 8 policies total (4 per table).
- `src/types/index.ts` — Added `Availability` and `TimeOff` types.
- `src/actions/availability.ts` — Server Actions: `saveAvailabilitySlots` (bulk replace — deletes all existing slots then inserts new ones for a staff member), `addTimeOff`, `removeTimeOff`.
- `src/app/(dashboard)/dashboard/availability/page.tsx` — Server Component: fetches the owner's staff record, existing availability slots, and time-off blocks. Passes data to the client component. Handles missing staff record gracefully.
- `src/components/availability/AvailabilityForm.tsx` — Client Component: weekly hours grid (7 days with checkbox toggles + start/end time inputs), save button, time-off section with list and add/remove. Inline validation for time ranges and date ordering.
- `src/app/(dashboard)/layout.tsx` — Added "Availability" nav link.

## Decisions made

- Bulk replace pattern for availability slots (delete all + insert new) rather than per-row CRUD — simpler and avoids tracking individual changes. Risk of data loss is minimal since it runs inside a single request and the UI always loads the full set.
- RLS for availability/time_off derives `business_id` through the `staff` table (subquery join) rather than carrying a direct `business_id` — keeps schema normalized, consistent with the `service_staff` pattern.
- Time-off uses date inputs (not datetime) since time-off is full-day blocks in this schema.
- HTML `<input type="time">` used for availability time inputs — returns `"HH:MM"` format which maps directly to Postgres `time` columns.

## Current state

- Availability page: weekly hours grid with day toggles + time inputs, time-off list with add/remove
- Dashboard nav: Dashboard, Services, Availability
- Build and lint pass clean (0 errors, 0 warnings)

## Next session starts with

**2.2 Slot Calculation Logic** — build the core slot-availability algorithm as a reusable Postgres function / Edge Function:
- Layered subtraction: weekly template → resolve to specific date in business timezone → subtract time-off → subtract existing non-cancelled bookings → subtract buffer → chunk by service duration → filter past/lead-time slots
- Callable identically from the public booking page and the dashboard
- Test against constructed scenarios (existing bookings, a day off, a fully booked day)

## Open questions

- None
