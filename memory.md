# Memory — 2.3 Timezone Handling

Last updated: 2026-07-15

## What was built

- Installed `date-fns` + `date-fns-tz` dependencies.
- `src/lib/timezone.ts` — Utility functions for timezone-aware operations:
  - `resolveSlotToUTC(dateStr, timeStr, timezone)` — converts business-local (date + time) to UTC Date using `fromZonedTime`
  - `formatUTCInTimezone(utcIsoString, timezone, formatStr)` — formats a UTC timestamp in a specific timezone
  - `formatDateOnly(dateStr)` — formats a date string (e.g. `"2026-07-20"`) for display
- `src/components/availability/AvailabilityForm.tsx` — Added `timezone` prop; displays business timezone next to "Weekly hours" heading; uses `formatDateOnly` for time-off date display.
- `src/app/(dashboard)/dashboard/availability/page.tsx` — Fetches business timezone from the businesses table; passes it to AvailabilityForm.

## Key decisions

- Timezone is displayed as the IANA name (e.g. `America/New_York`) next to "Weekly hours" so owners know the context for availability time inputs.
- The `<input type="time">` values are stored as `time` (no timezone) and interpreted as business-local time by the `get_available_slots` Postgres function via `AT TIME ZONE`.
- `date-fns-tz` `fromZonedTime` is the server-side equivalent of `AT TIME ZONE` for any client-side UTC conversion needs.

## Current state

- Lint and typecheck pass clean.
- Availability page shows the business timezone context.
- Timezone utility library ready for use by the public booking page (2.4) and dashboard components.

## Next session starts with

**2.4 Public Booking Page** — build the public-facing booking page at `[slug]/page.tsx`:
- Business header (logo, name, description) → service selection → staff selection → date picker → slot picker (calling `get_available_slots`) → contact form → confirmation
- Reads data through narrow public RPCs/views (not raw tables)
- Edge Function wrapper for `get_available_slots` (anonymous access)
- Timezone-aware display using `formatUTCInTimezone`

## Open questions

- None
