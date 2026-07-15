# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** Phase 1 — Foundation
**Last completed:** 2.1 Availability Schema & Settings UI
**Next:** 2.2 Slot Calculation Logic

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
- [ ] 2.2 Slot Calculation Logic
- [ ] 2.3 Timezone Handling
- [ ] 2.4 Public Booking Page
- [ ] 2.5 Booking Creation With Concurrency Protection
- [ ] 2.6 Booking Confirmation Email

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
