# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 2 — Core Booking Flow
**Last completed:** 2.6 Booking Confirmation Email
**Next:** 3.1 Dashboard Home

---

## Progress

### Phase 1 — Foundation

- [x] 1.1 Project Setup
- [x] 1.2 Auth — Sign Up / Log In
- [x] 1.3 Business Creation (Onboarding)
- [x] 1.4 Database Schema & RLS Foundation
- [x] 1.5 Services CRUD

### Phase 2 — Core Booking Flow

- [x] 2.1 Availability Schema & Settings UI
- [x] 2.2 Slot Calculation Logic
- [x] 2.3 Timezone Handling
- [x] 2.4 Public Booking Page
  - Migration 00008: security definer RPCs (`get_public_business`, `get_public_services`, `get_public_staff_for_service`, `create_public_booking`)
  - `src/app/[slug]/page.tsx` — Server Component, fetches business by slug
  - `src/components/booking/BookingFlow.tsx` — multi-step orchestrator (service → staff → date/slot → contact → confirm)
  - `src/components/booking/StepServiceSelect.tsx` — service cards
  - `src/components/booking/StepStaffSelect.tsx` — staff list + "Any available"
  - `src/components/booking/StepDateSlotPicker.tsx` — month calendar + morning/afternoon/evening slot groups
  - `src/components/booking/StepContactForm.tsx` — name, email, phone form
  - `src/components/booking/BookingConfirmation.tsx` — success screen with booking details
  - Slot re-validation before insert (in `create_public_booking` RPC)
  - Progress step indicator (1–4 circle badges)
  - max-width 720px, centered, single-column layout
- [x] 2.5 Booking Creation With Concurrency Protection
  - `supabase/functions/_shared/supabase-admin.ts` — service-role client for Deno
  - `supabase/functions/_shared/cors.ts` — CORS headers
  - `supabase/functions/create-booking/index.ts` — Edge Function replaces security definer RPC
    - Zod request validation
    - Service lookup + slot re-validation via `get_available_slots` RPC
    - Cancel token generation via Web Crypto API
    - Unique constraint violation (23505) catch with friendly error
    - Return `{ success, booking_id, cancel_token }`
  - `BookingFlow.tsx` — switched from `supabase.rpc("create_public_booking")` to `supabase.functions.invoke("create-booking")`
  - `tsconfig.json` — excluded `supabase/` directory to avoid Deno import errors during Next.js build
- [x] 2.6 Booking Confirmation Email
  - `supabase/migrations/00013_create_notification_log.sql` — new table for email delivery logging
  - `supabase/functions/_shared/email.ts` — Resend API client via fetch, notification log helper
  - `supabase/functions/_shared/templates.ts` — HTML email templates for customer confirmation and staff notification (inline styles, timezone-formatted dates, cancel link)
  - `create-booking` Edge Function now sends confirmation email to customer (with cancel link) and notification to assigned staff member after successful insert; failures logged to `notification_log` without blocking the API response
  - `BookingFlow.tsx` passes `app_url: window.location.origin` for cancel link construction

### Phase 3 — Dashboard

- [ ] 3.1 Dashboard Home
- [ ] 3.2 Calendar / Bookings View
- [ ] 3.3 Cancel & Reschedule (Owner/Staff Side)
- [ ] 3.4 Business Settings Page

### Phase 4 — Multi-Staff

- [ ] 4.1 Staff Invitation Flow
- [ ] 4.2 Per-Staff Availability & Calendars
- [ ] 4.3 Staff Removal Handling
- [ ] 4.4 Role-Based Permission Checks

### Phase 5 — Billing

- [ ] 5.1 Stripe Products & Checkout
- [ ] 5.2 Webhook Handler
- [ ] 5.3 Plan Gating
- [ ] 5.4 Billing Page

### Phase 6 — Polish

- [ ] 6.1 Scheduled Reminder Emails
- [ ] 6.2 Notification Log
- [ ] 6.3 Realtime Dashboard Updates
- [ ] 6.4 Mobile Responsiveness Pass
- [ ] 6.5 Deployment & CI/CD

---

## Decisions Made During Build

- global.css uses `@theme` block for design tokens (Tailwind v4). Tokens are defined once in globals.css, not in tailwind.config.ts.
- `context/ui-token.md` was renamed to `context/ui-tokens.md` to match the reference in AGENTS.md.
- `.env` file (with SECRET keys) is NOT committed; `.env.local` is also gitignored by the `.env*` pattern.
- Middleware (auth guard) deferred to ticket 1.2 — out of scope for 1.1.
- `src/lib/utils.ts` uses a simple `cn` helper without importing from tailwindcss (Tailwind v4 doesn't export ClassValue).

---

## Notes

- Auth forms built with native HTML elements + project design tokens (no shadcn/ui yet — not installed). Google SVG icon inlined to avoid a dependency install.
- `signIn` and `signUp` Server Actions use `redirect()` outside the try/catch (Next.js requires redirect to throw, so it must be after error handling returns).
- Middleware pattern follows `@supabase/ssr` v0.12 with `getAll`/`setAll` — cookie refresh happens during the same request via the locked `supabaseResponse` pattern.
- OAuth callback at `/auth/callback` exchanges the code for a session — no `supabaseAdmin` involved (Google OAuth uses anon key).
- Public booking page uses inline `BookingFlow` component state (no URL params for steps) — keeps the flow simple and avoids adding query params to the public URL.
- "Any available" staff: when selected, the picker calls `get_available_slots` for each staff member and shows slots tagged with staff names. Each slot carries the staff_id so booking submission knows which staff to assign.
- Booking creation now uses the `create-booking` Edge Function with service-role client. The security definer Postgres function (`create_public_booking`) from migration 00008 still exists but is no longer called from the frontend — it's retained as a fallback.
