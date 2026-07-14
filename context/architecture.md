# Architecture

System architecture and database schema for SlotFlow. This is the source of truth for table shapes, column types, and backend structure — any AI agent building a feature must check this file before creating or modifying a table, Edge Function, or storage bucket.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend framework | Next.js (App Router) |
| Backend | Supabase (Auth, Postgres, Storage, Edge Functions, Realtime) |
| Styling | Tailwind CSS v4 |
| Billing | Stripe (Checkout + Webhooks) |
| Email | Resend |
| Scheduled jobs | Supabase `pg_cron` → Edge Function |

---

## High-Level System Shape

```
Next.js (App Router)
  ├─ Server Components / Route Handlers / Server Actions
  │     → Supabase server client (cookies-based session)
  ├─ Client Components
  │     → Supabase browser client (session + Realtime subscriptions)
  │
Supabase
  ├─ Postgres — all business data, RLS on every table
  ├─ Auth — Owner/Staff accounts only (email/password + Google OAuth)
  ├─ Storage — business logos
  ├─ Edge Functions
  │     ├─ slot-availability     (RPC-style, callable from public + dashboard)
  │     ├─ create-booking        (validate + insert, concurrency-safe)
  │     ├─ stripe-webhook        (billing state, signature-verified)
  │     └─ send-reminders        (triggered by pg_cron every 5–15 min)
  └─ Realtime — `bookings` table channel, scoped per business_id

Stripe → webhook → Edge Function → subscriptions table
Resend → transactional email (confirmation, cancellation, reschedule, invite, reminder)
```

---

## Database Schema

All tables live in the `public` schema. All timestamps are stored in UTC (`timestamptz`). All primary keys are `uuid` (`gen_random_uuid()`).

### `businesses`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `owner_id` | uuid | FK → `auth.users.id` |
| `name` | text | |
| `slug` | text | unique, used in public URL |
| `logo_url` | text | nullable, Supabase Storage public URL |
| `description` | text | nullable |
| `timezone` | text | IANA tz name, e.g. `America/New_York` — required |
| `branding_color` | text | hex, nullable |
| `subscription_status` | text | `active` \| `past_due` \| `canceled` \| `none` |
| `plan_tier` | text | `free` \| `pro` |
| `created_at` | timestamptz | default `now()` |

### `staff`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `business_id` | uuid | FK → `businesses.id` |
| `user_id` | uuid | nullable — null until invite accepted |
| `name` | text | |
| `email` | text | |
| `role` | text | `owner` \| `staff` |
| `invite_status` | text | `pending` \| `accepted` |
| `invite_token` | text | nullable, single-use |
| `invite_expires_at` | timestamptz | nullable |
| `created_at` | timestamptz | default `now()` |

### `services`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `business_id` | uuid | FK → `businesses.id` |
| `name` | text | |
| `duration_minutes` | integer | |
| `price` | numeric | |
| `active` | boolean | default `true` |
| `created_at` | timestamptz | default `now()` |

### `service_staff` (join table)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `service_id` | uuid | FK → `services.id` |
| `staff_id` | uuid | FK → `staff.id` |

### `availability`

Recurring weekly pattern — not tied to a specific calendar date.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `staff_id` | uuid | FK → `staff.id` |
| `day_of_week` | integer | `0`–`6`, Sunday = `0` |
| `start_time` | time | local to business timezone |
| `end_time` | time | local to business timezone |

### `time_off`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `staff_id` | uuid | FK → `staff.id` |
| `date_start` | date | |
| `date_end` | date | |
| `reason` | text | nullable |

### `bookings`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `business_id` | uuid | FK → `businesses.id` |
| `staff_id` | uuid | FK → `staff.id` |
| `service_id` | uuid | FK → `services.id` |
| `customer_name` | text | |
| `customer_email` | text | |
| `customer_phone` | text | nullable |
| `start_time` | timestamptz | UTC |
| `end_time` | timestamptz | UTC |
| `status` | text | `confirmed` \| `cancelled` \| `completed` \| `no_show` |
| `cancel_token` | text | unique, unguessable — powers customer self-service cancel link |
| `reminder_sent_at` | timestamptz | nullable — set once the 24h reminder has been sent |
| `created_at` | timestamptz | default `now()` |

**Constraint:** unique index on (`staff_id`, `start_time`) filtered to `status != 'cancelled'` — the database-level double-booking safety net (see section below).

### `subscriptions`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `business_id` | uuid | FK → `businesses.id`, unique |
| `stripe_customer_id` | text | |
| `stripe_subscription_id` | text | nullable |
| `plan` | text | `free` \| `pro` |
| `status` | text | mirrors Stripe subscription status |
| `current_period_end` | timestamptz | nullable |

### `notification_log`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `booking_id` | uuid | FK → `bookings.id`, nullable (invite emails have no booking) |
| `type` | text | see Notification Events in project-overview.md |
| `status` | text | `sent` \| `failed` |
| `sent_at` | timestamptz | nullable |
| `error_message` | text | nullable |
| `retry_count` | integer | default `0` |
| `created_at` | timestamptz | default `now()` |

### `processed_webhook_events`

Idempotency guard for Stripe webhooks.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK |
| `stripe_event_id` | text | unique |
| `processed_at` | timestamptz | default `now()` |

---

## Multi-Tenancy & Row Level Security

- Every business-owned table carries `business_id`. RLS is enabled on every table from the moment it's created — never added later as an afterthought.
- The core policy pattern: look up `auth.uid()` → find the caller's `business_id` via their `staff` row → allow the operation only if the row's `business_id` matches. This lookup is written once as a reusable Postgres function and called from every policy rather than duplicated.
- Each table has **four separate policies** — SELECT, INSERT, UPDATE, DELETE — never one blanket policy. INSERT/UPDATE policies always re-derive the caller's actual `business_id` server-side; they never trust a `business_id` submitted by the client.
- The public booking page never queries `bookings`, `staff`, `subscriptions`, or any business-internal table directly as an anonymous user. It reads exclusively through a narrow public view/RPC (`public_booking_data`) that exposes only service names, durations, prices, staff names, and computed slots.
- Customer self-service cancel (`/booking/[token]/cancel`) authenticates via the unguessable `cancel_token` on the `bookings` row, not via RLS-scoped auth — the Edge Function looks up the booking by token server-side with the service role key, never exposing broader table access to the client.

Full policy rules, testing procedure, and edge cases live in the RLS section of the source project spec — always re-verify with a live cross-tenant test (two test businesses, attempt cross-access) before shipping any new table.

---

## Slot Availability — Core Backend Logic

Implemented as a Postgres function / Edge Function (`slot-availability`), callable identically from the public booking page and the dashboard, so the two surfaces can never drift out of sync.

Input: `business_id`, `staff_id` (or "any"), `service_id`, `date` (in business timezone).

Steps (see `library-docs.md` and `build-plan.md` for full implementation detail):

1. Resolve the staff member's recurring weekly `availability` template for that day of week, anchored to the specific calendar date in the business's timezone.
2. Subtract any overlapping `time_off` block.
3. Subtract existing non-cancelled `bookings` for that staff member on that date.
4. Subtract configured buffer time on both sides of every existing booking.
5. Chunk the remaining free gaps into slots sized to the selected `service.duration_minutes`.
6. Filter out any slot start time earlier than "now," and enforce the configured minimum lead time.

Output: an ordered array of open `start_time` values (UTC), ready to be converted to the customer's local timezone for display.

---

## Double-Booking Prevention

Two layers, both required:

1. **Application-level re-check** — the `create-booking` Edge Function re-runs `slot-availability` for the exact staff member and time range immediately before inserting, never trusting that a slot shown at page-load is still free.
2. **Database-level constraint** — a unique index on (`staff_id`, `start_time`) for non-cancelled bookings. If two requests race past the application check simultaneously, the second insert is rejected by Postgres itself, and the Edge Function returns a "this slot was just taken" response instead of creating a conflict.

---

## Timezone Handling

- All timestamps stored in UTC. `businesses.timezone` (IANA name) is the single source of truth for what a business's local hours mean.
- `availability` templates are interpreted in the business's timezone when resolved to a specific date — never in the server's timezone or the visiting customer's browser timezone.
- The public booking page converts UTC slot times to the customer's local timezone only at display time, and always shows the date alongside the time to avoid day-boundary confusion.
- DST transitions are treated as a first-class test case, not an edge case — any change to slot calculation must be re-tested across a DST boundary date.

---

## Storage Buckets

| Bucket | Access | Path pattern |
|---|---|---|
| `business-logos` | Public read, authenticated write scoped to owner | `logos/{business_id}/logo.{ext}` |

No customer-uploaded files exist in v1 — customers never authenticate and never upload anything.

---

## Realtime

- A Realtime channel on `bookings`, filtered server-side to the current `business_id`, powers the live dashboard update when a new booking comes in.
- No other table has a Realtime subscription in v1.

---

## Edge Functions Summary

| Function | Trigger | Purpose |
|---|---|---|
| `slot-availability` | Called from client (public + dashboard) | Returns computed open slots |
| `create-booking` | Called from public booking page | Re-validates + inserts booking, sends confirmation email |
| `stripe-webhook` | Stripe → HTTP POST | Verifies signature, updates `subscriptions`, idempotent |
| `send-reminders` | `pg_cron`, every 5–15 min | Finds bookings needing a 24h reminder, sends, marks sent |
