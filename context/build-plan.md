# Build Plan

## Core Principle

Full page UI built with mock data first — verified visually before any logic is written. Then functionality is built and wired to the UI step by step. Every feature must be visible and testable before moving to the next. No invisible backend phases.

---

## Phase 1 — Foundation

### 1.1 Project Setup

**Logic:**

- Initialize Next.js (App Router) project with TypeScript, Tailwind v4, Supabase client
- Set up Supabase project, connect environment variables
- **Done when:** app runs locally and successfully connects to Supabase (confirm via a simple test query)

---

### 1.2 Auth — Sign Up / Log In

**UI:**

- Sign-up page, login page — email/password fields + Google OAuth button

**Logic:**

- Supabase Auth: email/password + Google OAuth
- OAuth callback handler, session management
- Middleware protecting `/dashboard/*` and all its sub-routes
- **Done when:** a user can create an account, log out, and log back in

---

### 1.3 Business Creation (Onboarding)

**UI:**

- Onboarding form: business name, slug, timezone (dropdown), logo upload

**Logic:**

- Slug uniqueness validation with a clear error if taken
- On submit — create `businesses` row linked to the logged-in user as owner
- Auto-create a `staff` row for the owner (`role = owner`) so the owner is represented consistently with future multi-staff logic
- **Done when:** a new user signs up, completes onboarding, and has a `businesses` row plus an owner `staff` row saved

---

### 1.4 Database Schema & RLS Foundation

**Logic:**

- Create core tables: `businesses`, `staff`, `services`, `service_staff`
- Enable RLS on every table from the start; write baseline SELECT/INSERT/UPDATE/DELETE policies scoped to `business_id`
- **Done when:** logging in as two different test business owners, each can only see/edit their own business's rows (manually verified via a direct query, not just assumed from the UI)

---

### 1.5 Services CRUD

**UI:**

- Services page: list, add, edit, delete a service (name, duration, price, active toggle)

**Logic:**

- Server Actions for create/update/delete, scoped to the caller's business
- **Done when:** an owner can manage a full list of services, persisted in the database and correctly scoped by RLS

---

## Phase 2 — Core Booking Flow

### 2.1 Availability Schema & Settings UI

**UI:**

- Availability settings page — recurring weekly hours grid (per day of week, start/end time), plus a time-off list with add/remove

**Logic:**

- Create `availability` and `time_off` tables
- **Done when:** an owner can define "working Mon–Fri 9–5" and add a specific day off, saved to the database

---

### 2.2 Slot Calculation Logic

**Logic:**

- Implement the layered subtraction: weekly template → resolve to specific date in business timezone → minus time-off → minus existing non-cancelled bookings → minus configured buffer → chunk by selected service's duration → filter past/lead-time slots
- Build as a single reusable function (Edge Function / Postgres RPC) callable identically from the public booking page and the dashboard
- **Done when:** given a business, staff member, service, and date, the function returns an accurate list of open slots — tested manually against constructed scenarios (existing bookings, a day off, a fully booked day)

---

### 2.3 Timezone Handling

**Logic:**

- Store all times in UTC; store business timezone explicitly on the `businesses` row
- Convert correctly for display on both the public page and dashboard
- **Done when:** a booking made by a customer in a different timezone than the business shows the correct local time, and correct date, on both sides — tested with at least three timezones (business, one ahead, one behind), including a DST-transition date

---

### 2.4 Public Booking Page

**UI:**

- `yourapp.com/[business-slug]` — business header (logo, name, description) → service selection → staff selection ("any available" included) → date calendar → slot picker → contact form (name, email, phone)

**Logic:**

- Reads scoped exclusively through the narrow public view/RPC — never the raw `bookings`, `staff`, or business-internal tables
- **Done when:** a customer can browse a business's public page and see real, accurate availability end to end

---

### 2.5 Booking Creation With Concurrency Protection

**Logic:**

- On submit, re-validate the slot is still free server-side before inserting
- Unique index on `staff_id` + `start_time` for non-cancelled bookings
- Handle the conflict gracefully with a "this slot was just taken, please choose another" message if the constraint is hit
- Generate an unguessable `cancel_token` on insert
- **Done when:** two rapid, near-simultaneous booking attempts for the same slot result in exactly one successful booking and one clear rejection message (test this deliberately, don't assume it works)

---

### 2.6 Booking Confirmation Email

**Logic:**

- Send a confirmation email to the customer (with their unique cancel link) and a notification to the assigned staff member/owner immediately after a successful booking
- **Done when:** both parties receive an accurate confirmation email after a real test booking

---

## Phase 3 — Dashboard

### 3.1 Dashboard Home

**UI:**

- Today's bookings list, quick stats (bookings this week, upcoming count, cancellations)
- Incomplete-setup banner if the business has no services or no availability configured yet

**Logic:**

- **Done when:** logging in shows a live, accurate snapshot of the business's current booking activity

---

### 3.2 Calendar / Bookings View

**UI:**

- Day/week view of all bookings, filterable by staff member
- Click a booking → full details panel/modal

**Logic:**

- **Done when:** an owner can visually browse their schedule and drill into any individual booking

---

### 3.3 Cancel & Reschedule (Owner/Staff Side)

**Logic:**

- Cancel a booking — status update to `cancelled`, never deletion
- Reschedule a booking by picking a new slot (re-runs slot calculation + concurrency check from 2.5)
- Trigger the correct notification to the customer on either action
- **Done when:** an owner can cancel or move a booking, the customer is notified, and the freed slot becomes bookable again

---

### 3.4 Business Settings Page

**UI:**

- Edit business name, logo, description, branding color, contact info, view booking page URL

**Logic:**

- **Done when:** changes here are reflected on the public booking page

---

## Phase 4 — Multi-Staff

### 4.1 Staff Invitation Flow

**UI:**

- Staff page: staff list, invite-by-email form, pending-invite list with revoke action

**Logic:**

- Owner invites by email → creates pending `staff` row → generates single-use, expiring (7-day) token → sends invite email
- Invited person signs up/logs in via the token link → `staff` row linked to their real `user_id`, status flips to `accepted`
- Handle expired/duplicate invite edge cases: expired invites show a clear message with a resend option; re-inviting the same pending email refreshes the existing token rather than creating a duplicate row
- **Done when:** a real invite email can be sent, clicked, and results in a second working account with dashboard access scoped to that business

---

### 4.2 Per-Staff Availability & Calendars

**UI:**

- Availability settings become per-staff-member (owner selects which staff member they're editing)
- Dashboard calendar view becomes staff-aware (filter dropdown from 3.2 now fully functional)

**Logic:**

- Slot calculation and dashboard calendar view are staff-aware end to end
- **Done when:** two staff members on the same business have independent schedules, and customers can book either one correctly

---

### 4.3 Staff Removal Handling

**Logic:**

- Implement the chosen policy for a removed staff member's existing future bookings (reassign to another staff member, cancel + notify affected customers, or block removal until their calendar is empty)
- Past/completed bookings always remain intact regardless of the chosen policy
- **Done when:** removing a staff member behaves predictably and never silently orphans or deletes booking history

---

### 4.4 Role-Based Permission Checks

**Logic:**

- Staff-role users can only manage their own schedule/bookings; Owner retains full access (billing, staff management, all bookings)
- Permission checks re-evaluate on every request — never rely on a cached role from login
- **Done when:** logging in as a Staff account confirms restricted access matches the intended role boundaries

---

## Phase 5 — Billing

### 5.1 Stripe Products & Checkout

**UI:**

- Billing page: current plan display, "Upgrade to Pro" button

**Logic:**

- Set up Stripe products/prices for each plan tier
- "Upgrade" button creates a Checkout session with `business_id` in metadata → redirects to Stripe
- **Done when:** an owner can complete a real (test-mode) Stripe checkout and land back on a success page

---

### 5.2 Webhook Handler

**Logic:**

- Build the Edge Function webhook endpoint; verify Stripe's signature before trusting any payload
- Handle `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`
- Idempotency via a `processed_webhook_events` table keyed on Stripe event ID
- **Done when:** each event type correctly updates the `subscriptions` table, and re-sending the same test event doesn't cause duplicate effects

---

### 5.3 Plan Gating

**Logic:**

- Concrete limits per tier (e.g. Free = 1 staff member / 20 bookings per month; Pro = unlimited)
- Limits enforced at the point of action (blocking the action server-side), with a clear upgrade prompt — never just cosmetic on a pricing page
- **Done when:** hitting a plan limit on Free tier actually blocks the action and prompts an upgrade

---

### 5.4 Billing Page

**UI:**

- Current plan, renewal date, invoice history, link to Stripe's customer portal

**Logic:**

- **Done when:** an owner can view their billing status and manage/cancel their subscription without contacting support directly

---

## Phase 6 — Polish

### 6.1 Scheduled Reminder Emails

**Logic:**

- `pg_cron`-triggered Edge Function every 5–15 minutes finds bookings needing a 24-hour reminder that haven't received one yet
- `reminder_sent_at` set immediately after a successful send, before moving to the next booking, to prevent duplicates
- Retry-safe failure handling with a capped retry count for permanently failing addresses
- **Done when:** a test booking made ~24 hours out correctly receives exactly one reminder email, and re-running the job doesn't send a duplicate

---

### 6.2 Notification Log

**Logic:**

- Add/populate `notification_log` (booking_id, type, status, sent_at, error_message, retry_count) for every notification type
- **Done when:** you can look up any booking and see its full notification history, including any failures

---

### 6.3 Realtime Dashboard Updates

**Logic:**

- Supabase Realtime subscription on `bookings`, scoped to `business_id`, so new bookings appear on the dashboard live
- **Done when:** opening the dashboard in one tab and creating a booking from another shows the update appear automatically

---

### 6.4 Mobile Responsiveness Pass

**Logic:**

- Review both the public booking page and the owner dashboard on mobile viewport sizes; fix layout issues
- **Done when:** the full booking flow and core dashboard actions (view bookings, cancel) work cleanly on a phone-sized screen

---

### 6.5 Deployment & CI/CD

**Logic:**

- Deploy frontend (Vercel), confirm Supabase production environment is properly configured (separate from local/dev)
- Set up a basic CI pipeline (lint + build check on push)
- **Done when:** the live, deployed URL is fully functional end-to-end, matching local behavior

---

## Feature Count

| Phase | Features |
|---|---|
| Phase 1 — Foundation | 5 |
| Phase 2 — Core Booking Flow | 6 |
| Phase 3 — Dashboard | 4 |
| Phase 4 — Multi-Staff | 4 |
| Phase 5 — Billing | 4 |
| Phase 6 — Polish | 5 |
| **Total** | **28** |
