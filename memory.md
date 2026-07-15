# Memory — 1.4 Database Schema & RLS Foundation

Last updated: 2026-07-15

## What was built

- `supabase/migrations/00002_create_services_and_service_staff.sql` — `services` table (name, duration_minutes, price, active, business_id) and `service_staff` join table. All RLS policies scoped via `get_user_business_id()`. `service_staff` policies derive `business_id` through the services table (subquery join) since the join table carries no direct `business_id`.
- `src/types/index.ts` — Added `Service` and `ServiceStaff` types.

## Decisions made

- `service_staff` does not carry its own `business_id` — it inherits tenant scoping through the `services` table via a subquery in RLS policies. Keeps the schema normalized and avoids redundant columns.
- All four policy types (SELECT/INSERT/UPDATE/DELETE) use `exists (select 1 from services where ...)` for `service_staff` — ensures the caller's business owns both the service and (implicitly via the services row) the relationship.
- `duration_minutes` has a `check (duration_minutes > 0)` constraint and `price` has `check (price >= 0)` — basic integrity enforced at DB level.

## Current state

- All foundation tables created: `businesses`, `staff`, `services`, `service_staff`
- RLS enabled on all four with separate SELECT/INSERT/UPDATE/DELETE policies
- Reusable `get_user_business_id()` function used across all policies
- Build and lint pass clean (0 errors, 0 warnings)

## Next session starts with

**1.5 Services CRUD** — build the UI and Server Actions for managing services:
- `src/actions/services.ts` — create, update, delete, toggle active
- `src/app/(dashboard)/services/page.tsx` — list, add, edit, delete services (name, duration, price, active)
- Must be scoped to the caller's business via RLS (already in place from 1.4)

## Open questions

- None
