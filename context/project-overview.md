# Project Overview

## About the Project

SlotFlow is a multi-tenant booking and scheduling SaaS for service businesses — salons, clinics, tutors, consultants, and similar appointment-based businesses. Any business can sign up, build a branded public booking page in minutes, add staff and services, and let customers book appointments online without ever creating an account. Business owners run everything from a dashboard; customers only ever see a simple public booking page.

Every business's data is fully isolated from every other business (multi-tenancy) even though all businesses share the same application and the same Postgres database — isolation is enforced at the database level via Row Level Security, not just in application code.

---

## The Problem It Solves

Service businesses lose bookings to phone tag, double-booked calendars, and no-shows caused by missed reminders. Generic calendar tools aren't built for a business with multiple staff members, different service durations, and customers who need to self-serve without an account.

SlotFlow eliminates all of that: customers book themselves in seconds against real-time availability, owners get a live dashboard of what's happening today, staff each get their own calendar, and reminder emails go out automatically. The owner just shows up and runs the business — the scheduling logistics are handled.

---

## Pages

```
/                          → Marketing landing page
/login                     → Auth page (email/password + Google OAuth)
/signup                    → Sign-up page
/onboarding                → Business profile creation (first login only)
/[business-slug]           → Public booking page (no login required)
/booking/[token]/cancel    → Customer self-service cancel (token link, no login)
/invite/[token]            → Staff invite acceptance (token link)
/dashboard                 → Overview, today's bookings, quick stats
/dashboard/calendar        → Day/week bookings view, filterable by staff
/dashboard/services        → Services CRUD
/dashboard/staff           → Staff list, invites, per-staff availability (Owner only)
/dashboard/availability    → Working hours + time-off settings
/dashboard/settings        → Business profile, branding, booking page URL
/dashboard/notifications   → Reminder/email toggle settings
/dashboard/billing         → Plan, upgrade, invoices (Owner only)
```

---

## Navigation

Top navbar. Clean and minimal, role-aware:

```
Dashboard    Calendar    Services    Staff*    Billing*
```

`*` Staff and Billing are Owner-only nav items — hidden entirely for Staff-role users, not just disabled.

Full width layout on all authenticated pages. No sidebar. The public booking page (`/[business-slug]`) has its own minimal branded header — no dashboard nav at all.

---

## Core User Flow

### Landing Page

- Hero section, feature highlights, pricing preview, sign-up CTA
- Logged-in users hitting `/` → redirect to `/dashboard`
- Logged-out users clicking any CTA → `/login` or `/signup`

### Onboarding (first login only)

- After first sign-up → redirect to `/onboarding`
- Business profile form: name, slug (unique URL), timezone, logo
- Slug uniqueness validated live with a clear error if taken
- On submit → creates `businesses` row, auto-creates an owner `staff` row, redirects to `/dashboard`

### Business Setup

- Owner adds services (name, duration, price)
- Owner sets recurring weekly availability + any time-off blocks
- Owner optionally invites staff members
- Owner shares the public booking link (`yourapp.com/[business-slug]`) with customers

### Public Booking Page (customer flow, no account)

- Customer visits `/[business-slug]`
- Selects a service → selects a staff member (or "any available") → picks a date on a calendar
- Sees real, computed open time slots for that date, staff member, and service duration
- Picks a slot → enters name, email, phone → confirms
- Server re-validates the slot is still free before inserting (concurrency protection)
- Confirmation screen shown + confirmation email sent to customer and staff/owner
- Customer's confirmation email includes a unique cancel link (`/booking/[token]/cancel`)

### Owner / Staff Day-to-Day

- Log in → dashboard shows today's bookings and quick stats
- Realtime: new bookings appear on the dashboard live, without refreshing
- Calendar view → day/week, filterable by staff member, click a booking for full details
- Cancel or reschedule a booking → correct notification sent to the customer automatically
- Check billing status occasionally from the billing page

### Staff Invitation

- Owner enters a staff email on the Staff page → `staff` row created with `invite_status = pending`
- Single-use, expiring (7-day) token generated → invite email sent
- Invited person clicks the link → signs up or logs in → `user_id` linked to the existing `staff` row, `invite_status` flips to `accepted`
- Owner can view and revoke pending invites at any time
- Owner can remove an active staff member — future bookings are handled per the chosen policy (reassign, cancel + notify, or block removal); past bookings are always preserved

### Billing

- Owner clicks "Upgrade to Pro" on the billing page → Stripe Checkout session created (business_id passed as metadata)
- Owner completes payment on Stripe's hosted page → redirected back to a success page
- Stripe webhook (not the redirect) is the source of truth — updates the `subscriptions` table
- Plan limits enforced at the point of action (e.g. blocked from adding a 2nd staff member on Free tier), not just shown cosmetically on a pricing page

---

## Data Architecture

### Business-Owned Data

- Lives across `businesses`, `staff`, `services`, `service_staff`, `availability`, `time_off`, `bookings`, `subscriptions`
- Every table carries a `business_id` column
- Isolated at the database level via Row Level Security — never relies on application code alone to filter correctly
- Only ever modified by an authenticated Owner/Staff user scoped to their own business, or by the system on their behalf (e.g. webhook updating `subscriptions`)

### Public/Anonymous Data

- Customers are never authenticated — a booking is tied only to the `customer_name`, `customer_email`, `customer_phone` stored directly on the `bookings` row
- Anonymous access to business data is exposed only through a narrow, purpose-built read path (view/RPC): service names, durations, prices, staff names, and computed available slots — never the full `bookings` table, never billing or staff-internal data
- Customer self-service (cancel) is authenticated only by an unguessable per-booking token, not a login

---

## Features In Scope

- Public branded booking page per business (`/[business-slug]`)
- Service selection → staff selection (or "any available") → date/slot picker → contact form → confirm
- Layered slot availability calculation (weekly template → time-off → existing bookings → buffer → chunk by service duration → filter past/lead-time)
- Concurrency-safe booking creation (server re-validation + DB-level uniqueness constraint)
- Timezone-correct availability (UTC storage, business-timezone-anchored templates, customer-local display)
- Owner/Staff dashboard: today's bookings, quick stats, calendar/agenda view
- Realtime dashboard updates on new bookings
- Services CRUD (name, duration, price, active flag, which staff can perform it)
- Staff invitation flow with expiring single-use tokens
- Per-staff recurring availability + time-off blocks
- Owner/staff cancel & reschedule with automatic customer notification
- Customer self-service cancellation via unique email link (token-based, no login)
- Booking confirmation, cancellation, and reschedule emails
- Scheduled 24-hour-before reminder emails with duplicate-prevention and retry-safe failure handling
- Notification log for debugging delivery issues
- Stripe billing — Checkout, webhook-driven subscription state, plan gating enforced server-side
- Row Level Security on every business-owned table, verified via manual cross-tenant testing
- Mobile-responsive dashboard and booking page

---

## Features Out of Scope

- Platform admin panel (businesses fully self-serve for v1)
- Customer accounts / customer login
- SMS reminders (email only for v1)
- Payment collection from customers (businesses don't charge through SlotFlow — Stripe billing is only for the business's own SaaS subscription)
- Cancellation fee collection
- Multi-location businesses (one business = one location/timezone for v1)
- Recurring/repeating bookings
- Waitlists for fully booked days
- Native mobile app
- Public API for third-party integrations
- Custom domains for booking pages (subdomain/slug only)
- Marketplace/discovery of businesses on the platform

---

## Notification Events

```typescript
booking_confirmed;     // fires on successful booking insert  → email to customer + staff/owner
booking_cancelled;     // fires on cancellation (either side) → email to the other party
booking_rescheduled;   // fires on reschedule (either side)   → email with old + new time
staff_invited;         // fires when Owner sends a staff invite → email to invitee
reminder_sent;         // fires ~24h before appointment       → email to customer
```

These five event types are the only entries in `notification_log.type` for v1. Do not add more without updating this list first.

---

## Target User

A service-business owner (salon, clinic, tutor, consultant, or similar) who:

- Currently takes bookings by phone, text, or a generic calendar tool not built for their business
- Has one or more staff members whose schedules need to be tracked independently
- Wants customers to be able to book themselves without calling or creating an account
- Wants to stop losing bookings to double-booking or missed reminders
- Is comfortable managing their business from a simple web dashboard, often from their phone between clients

---

## Success Criteria

- A new business owner can sign up, create their business, add a service, set availability, and share a working public booking link in under 5 minutes
- A customer can complete an entire booking — service, staff, slot, contact info, confirmation — in under 60 seconds with zero friction
- Two near-simultaneous booking attempts for the same slot always result in exactly one successful booking and one clear rejection message
- A booking made by a customer in a different timezone than the business always displays the correct local time on both sides
- Cross-tenant data access is verified to fail during manual RLS testing — Business A can never read or write Business B's data
- Stripe billing state is always driven by webhook events, never by the checkout redirect alone, and survives duplicate webhook delivery without side effects
- A test booking made ~24 hours out receives exactly one reminder email, even if the reminder job runs multiple times
- Dashboard reflects new bookings in real time without a manual refresh
- UI is visually consistent and fully usable on a phone-sized screen across both the dashboard and the public booking page
