# AGENTS.md — SlotFlow

> **Read this file first, every session, before touching any code.** It is the entry point. After this, read `context/project-overview.md` and `context/architecture.md` in full before starting any feature, then only the other `context/` files relevant to what you're building.

---

## 0. Prerequisites — Do This Before Starting a Session

Some setup steps are dashboard/browser actions that no AI agent can do on your behalf. Do these first, or the very first session will stall mid-ticket waiting on a key that doesn't exist yet.

**Needed before ticket 1.1 (Project Setup):**

- [ ] Node.js 20+ installed locally
- [ ] A Supabase project created at supabase.com — note down:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API)
- [ ] Supabase CLI installed (`npm i -g supabase`) and `supabase link --project-ref <ref>` run once, so migrations can push
- [ ] An empty git repo initialized locally, with `AGENTS.md`, `context/`, and `skills/` already in place (as delivered)
- [ ] `.env.local` created at the project root, Supabase keys filled in, everything else left blank for now

**Not needed yet — obtain when you reach that phase, don't block on these upfront:**

- Google Cloud OAuth client ID/secret — needed at ticket 1.2 (Auth)
- Resend API key — needed at ticket 2.6 (Booking Confirmation Email)
- Stripe secret key, webhook secret, and a Pro price created in test mode — needed at Phase 5 (Billing)

**What ticket 1.1 will actually do once the above is ready:**

`npx create-next-app` will be run with flags matching this doc's conventions:

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

Then the Supabase client files (`src/lib/supabase-client.ts`, `src/lib/supabase-server.ts`) get created per `context/library-docs.md`, and a trivial test query confirms the connection. If any Supabase key is missing, the session will stop and ask you for it rather than guessing — that's expected, not a bug.

---

## 1. Project Overview

SlotFlow is a **single-repo, full-stack** application. This repo is everything — Next.js UI, authentication, database schema, and backend logic. There is no separate backend service. Business logic that would live in a traditional backend instead lives in Supabase: Postgres (with Row Level Security), Auth, Storage, Edge Functions, and Realtime.

One-line product description: a multi-tenant booking and scheduling SaaS for service businesses (salons, clinics, tutors, consultants) — businesses set up a branded public booking page, customers book appointments with zero friction and no account, and owners run everything from a dashboard.

---

## 2. Core Technologies

- **Framework**: Next.js (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Backend**: Supabase — Auth, Postgres, Storage, Edge Functions, Realtime
- **Auth**: Supabase Auth — email/password + Google OAuth. Owners and Staff only; customers never authenticate.
- **Billing**: Stripe (Checkout + Webhooks, webhook handled by a Supabase Edge Function)
- **Email**: Resend (transactional email — confirmation, cancellation, reschedule, invite, reminder)
- **Timezone handling**: `date-fns-tz`
- **Forms**: `react-hook-form` + `zod`
- **Scheduled jobs**: Supabase `pg_cron` → Edge Function

This repo has no separate Express/Node backend. If a task seems to need a standalone backend service, it almost certainly belongs in a Supabase Edge Function instead — check `context/architecture.md` before assuming otherwise.

---

## 3. Project Structure

```
/
├── AGENTS.md                          ← this file
├── context/                           ← read after this file
│   ├── project-overview.md
│   ├── architecture.md
│   ├── build-plan.md
│   ├── progress-tracker.md
│   ├── code-structure.md
│   ├── library-docs.md
│   ├── ui-rules.md
│   ├── ui-tokens.md
│   └── ui-registry.md
├── skills/                            ← /architect /imprint /recover /remember /review
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                       → Landing page
│   │   ├── (auth)/login/page.tsx
│   │   ├── (auth)/signup/page.tsx
│   │   ├── auth/callback/route.ts         → Supabase OAuth callback — the only non-webhook route handler in this repo
│   │   ├── onboarding/page.tsx            → Business creation, first login only
│   │   ├── [slug]/page.tsx                → Public booking page, no auth, own layout
│   │   ├── booking/[token]/cancel/page.tsx → Customer self-service cancel, no auth
│   │   ├── invite/[token]/page.tsx        → Staff invite acceptance
│   │   └── (dashboard)/                   → authenticated shell, top navbar, auth guard
│   │       ├── layout.tsx
│   │       ├── dashboard/page.tsx
│   │       ├── dashboard/calendar/page.tsx
│   │       ├── dashboard/services/page.tsx
│   │       ├── dashboard/staff/page.tsx           → Owner only
│   │       ├── dashboard/availability/page.tsx
│   │       ├── dashboard/settings/page.tsx
│   │       ├── dashboard/notifications/page.tsx
│   │       └── dashboard/billing/page.tsx         → Owner only
│   ├── components/
│   │   ├── ui/                            → shadcn/ui only
│   │   ├── layout/                        → Navbar, Footer
│   │   ├── booking/                       → ServiceSelect, StaffSelect, SlotPicker, BookingForm
│   │   ├── dashboard/                     → StatsBar, RecentActivity, CalendarView
│   │   ├── services/
│   │   ├── staff/
│   │   └── billing/
│   ├── actions/                           → Server Actions, one file per domain
│   │   ├── business.ts
│   │   ├── services.ts
│   │   ├── staff.ts
│   │   ├── availability.ts
│   │   ├── bookings.ts
│   │   └── billing.ts
│   ├── lib/
│   │   ├── supabase-client.ts             → browser context only
│   │   ├── supabase-server.ts             → server context only (Server Components, Server Actions, route handlers)
│   │   ├── resend.ts
│   │   ├── constants.ts                   → BUFFER_MINUTES_DEFAULT, MIN_LEAD_TIME_MINUTES, etc.
│   │   └── utils.ts
│   └── types/
│       └── index.ts                       → shared types (Business, Staff, Service, Booking, etc.)
├── middleware.ts                          → stays at repo root, outside src/, per Next.js convention
└── supabase/                              → outside src/ — Deno Edge Functions are not part of the Next.js app
    ├── migrations/                        → SQL schema + RLS policies
    └── functions/
        ├── slot-availability/
        ├── create-booking/
        ├── stripe-webhook/
        └── send-reminders/
```

`src/lib/supabase-admin.ts` (the service-role client that bypasses RLS) lives **inside `supabase/functions/`**, not in `src/lib/`, because it must never be reachable from anything the Next.js app bundles for the browser. `supabase/` sits outside `src/` entirely — it's Deno runtime code, not part of the Next.js build.

The `@/` import alias in `tsconfig.json` should point to `src/*`:

```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

---

## 4. Page Structure

### 4.1 Public Pages (no auth)

- **Landing** (`src/app/page.tsx`)
- **Login** (`src/app/(auth)/login/page.tsx`) — email/password + Google OAuth
- **Signup** (`src/app/(auth)/signup/page.tsx`) — email/password + Google OAuth
- **Public booking page** (`src/app/[slug]/page.tsx`) — service → staff → slot → contact form → confirm. Own minimal branded layout, not the dashboard shell.
- **Customer cancel** (`src/app/booking/[token]/cancel/page.tsx`) — token-authenticated, no login
- **Staff invite acceptance** (`src/app/invite/[token]/page.tsx`) — token-authenticated, leads into signup/login

### 4.2 Authenticated App (`(dashboard)`, top navbar layout)

- **Dashboard** (`dashboard/page.tsx`) — today's bookings, quick stats, incomplete-setup banner
- **Calendar** (`dashboard/calendar/page.tsx`) — day/week view, filterable by staff
- **Services** (`dashboard/services/page.tsx`) — CRUD
- **Staff** (`dashboard/staff/page.tsx`) — **Owner only.** Invite, pending invites, per-staff availability entry point
- **Availability** (`dashboard/availability/page.tsx`) — recurring hours + time-off, per staff member
- **Settings** (`dashboard/settings/page.tsx`) — business profile, branding, booking page URL
- **Notifications** (`dashboard/notifications/page.tsx`) — reminder toggle, timing
- **Billing** (`dashboard/billing/page.tsx`) — **Owner only.** Plan, upgrade, invoices

Staff-role users never see the Staff or Billing nav items at all — not disabled, absent. Do not add pages beyond the ones above without checking `project-overview.md`'s "Features Out of Scope" list first.

---

## 5. Data & Backend Integration

There is no external API to call — this repo talks to Supabase directly. The right layer depends on what the operation needs:

| Layer | Use for | Example |
|---|---|---|
| **Server Component data fetching** | Reading data to render a page | Dashboard stats, bookings list, services list |
| **Server Actions** (`src/actions/`) | Authenticated mutations from Owner/Staff — RLS does the tenant scoping | Create a service, save availability, cancel a booking |
| **Route Handler** (`src/app/api/` — none currently exist beyond the OAuth callback) | Only if a mutation genuinely can't be a Server Action (rare) | — |
| **Supabase Edge Function** (`supabase/functions/`) | Anything that must run with the service-role key, must be callable from an unauthenticated context, or is triggered externally | `slot-availability`, `create-booking` (anonymous customer), `stripe-webhook` (Stripe → server), `send-reminders` (pg_cron) |

Every Server Action and Edge Function returns `{ success: boolean, data?: T, error?: string }` — never a bare value, never a thrown error crossing the boundary. Full conventions in `context/code-structure.md`.

The public booking page and the customer cancel page never query Postgres directly with the anon key beyond the narrow public view/RPC described in `context/architecture.md` — booking creation and cancellation for anonymous customers always go through an Edge Function using the service-role client, never the RLS-scoped browser client.

---

## 6. Authentication

This repo owns authentication completely via Supabase Auth:

- `src/lib/supabase-client.ts` — the only auth import allowed in Client Components
- `src/lib/supabase-server.ts` — Server Components, Server Actions, the OAuth callback route
- `middleware.ts` / the `(dashboard)/layout.tsx` guard — protects every route under `(dashboard)`
- Google OAuth callback handled at `src/app/auth/callback/route.ts`
- Sessions stored in httpOnly cookies via `@supabase/ssr` — never write custom token or password code anywhere in this repo
- Customers are **never** authenticated. A booking is identified only by `customer_email`/`customer_phone` on the row, and self-service actions are authenticated by an unguessable per-booking token, not a session
- Role (`owner` / `staff`) is read from the `staff` table on every request via RLS — never cached on the client as the source of truth for what a user can do

---

## 7. Context Files — Read in This Order

1. `context/project-overview.md` — what's being built, pages, user flows, scope
2. `context/architecture.md` — full database schema, RLS pattern, slot-calculation logic, double-booking prevention, timezone handling, Edge Functions
3. `context/build-plan.md` — what's built in what order, phase by phase
4. `context/progress-tracker.md` — what's actually done so far
5. `context/code-structure.md` — how code in this repo must be written
6. `context/library-docs.md` — exact usage patterns for Supabase, Stripe, Resend, timezone handling, pg_cron, Zod
7. `context/ui-rules.md` + `context/ui-tokens.md` — visual rules and design tokens
8. `context/ui-registry.md` — what's already been built, to match before inventing something new

---

## 8. Skills Installed

All in `skills/`. Use them — don't skip them because a task feels small.

| Skill | When to run it |
|---|---|
| `/architect` | Before building any new feature — think it through and confirm a plan first |
| `/imprint` | After building any UI component — capture its patterns to `ui-registry.md` |
| `/review` | After finishing any feature — verify it against the plan, the architecture, and the design system |
| `/recover` | The moment something goes wrong — diagnose before re-prompting |
| `/remember save` / `/remember restore` | End / start of every session |

---

## 9. UI Guidelines

- Tailwind v4, tokens via `@theme` in `globals.css` — never hardcode hex values or use Tailwind's built-in color classes.
- Top navbar for both the authenticated dashboard and the public pages — no sidebar, no drawer. The public booking page uses its own minimal branded header, not the dashboard navbar.
- Font is Inter via `next/font/google`.
- Booking status badges (`confirmed` / `completed` / `cancelled` / `no_show`) always use the fixed color mapping in `ui-tokens.md` — never a one-off color per screen.
- Unavailable time slots are never rendered as disabled buttons — they are omitted entirely.
- Full detail in `context/ui-rules.md` and `context/ui-tokens.md`.

---

## 10. Development Workflow

- `npm run dev` — start the Next.js dev server
- `npm run build` — production build
- `npm run lint` — lint
- `supabase start` — start the local Supabase stack (Postgres, Auth, Storage, Realtime)
- `supabase functions serve` — run Edge Functions locally
- `supabase db push` — apply migrations in `supabase/migrations/`
- Stripe webhooks locally: `stripe listen --forward-to <local-edge-function-url>`

Nothing beyond static UI with mock data works end to end without the local Supabase stack running.

---

## 11. Environment Variables

```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...          # Edge Functions only — never in anything bundled for the browser
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
STRIPE_PRO_PRICE_ID=...
RESEND_API_KEY=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

`SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are Edge-Function-only secrets — never reference them from `src/app/`, `src/components/`, or `src/actions/`, and never prefix any of them with `NEXT_PUBLIC_`.

---

## 12. Best Practices & Invariants

- TypeScript strict, no `any`.
- Server Components by default; `"use client"` only when state/effects/browser APIs/event listeners/Realtime subscriptions require it.
- The only route handler in this entire repo is `src/app/auth/callback/route.ts`. Do not add API routes for business logic — it belongs in a Server Action or a Supabase Edge Function.
- Every data-fetching component has a loading state and an error state — no silent failures.
- Every booking-affecting mutation (create, cancel, reschedule) re-validates slot availability server-side immediately before writing — never trust that a slot shown on page load is still free.
- Never show a raw Postgres or Stripe error string to the user — always translate to human-readable text.

---

## 13. Security

- Sessions in httpOnly cookies, managed entirely by `@supabase/ssr` — never write custom auth code.
- Every business-owned table has Row Level Security enabled from the moment it's created, with separate SELECT/INSERT/UPDATE/DELETE policies — never a single blanket policy, and INSERT/UPDATE policies always re-derive the caller's `business_id` server-side rather than trusting a client-submitted value.
- The service-role key exists only inside `supabase/functions/` — it must never be imported anywhere reachable from the browser bundle.
- Stripe webhook signatures are always verified before any payload is trusted.
- Sanitize and validate all form inputs client-side with `zod` before sending — RLS and Edge Function validation are the real security boundary, but don't rely on the client skipping validation as a shortcut.
- Never log a JWT, OAuth token, Stripe secret, or any `.env` value to the console or to `memory.md`.
