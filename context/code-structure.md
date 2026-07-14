# Code Standards

Implementation rules and conventions for the entire project. The AI agent must follow these in every session without exception. These rules prevent pattern drift across sessions.

---

## Engineering Mindset

The AI agent on this project operates as a senior engineer. This means:

- **Think before implementing** — understand what is being built and why before writing a single line
- **Read context files first** — never assume, always verify against architecture.md and project-overview.md
- **Scope is sacred** — only build what the current feature requires. Never go beyond scope even if it seems helpful
- **Every feature must be testable** — if it cannot be verified immediately after implementation, it is incomplete
- **Clean over clever** — simple readable code that a junior developer can understand is always preferred over clever abstractions
- **One thing at a time** — complete one feature fully before touching the next
- **Failures are expected** — wrap all Edge Function and Server Action operations in try/catch, log failures, never let one failure crash everything (this matters most in the reminder batch job and the Stripe webhook — one bad row must never take down the rest of the batch)

---

## TypeScript

- Strict mode enabled in tsconfig.json — no exceptions
- Never use `any` — use `unknown` and narrow the type
- Never use type assertions (`as SomeType`) unless absolutely necessary and commented why
- All function parameters and return types must be explicitly typed
- Use `type` for object shapes and unions — use `interface` only for extendable component props
- All async functions must have proper error handling — never let promises float unhandled
- Use `const` by default — only use `let` when reassignment is necessary

---

## Next.js Conventions

- App Router only — no Pages Router
- All components are Server Components by default
- Only add `"use client"` when the component requires:
  - useState or useReducer
  - useEffect
  - Browser APIs
  - Event listeners
  - Realtime subscriptions (Supabase channel)
  - Third party client-only libraries
- Never add `"use client"` to layout files unless absolutely required
- Data fetching happens in Server Components — never fetch in Client Components directly
- Route handlers live in `app/api/` — never put business logic directly in route handlers, delegate to `lib/` or `agent/`-style modules
- Server Actions live in `actions/` — never define Server Actions inline in components
- Caching is uncached by default — all dynamic code (bookings, availability) runs at request time; a stale cached slot list is a booking bug
- Always read Next.js documentation before implementing any Next.js specific feature — APIs may differ from training data

---

## File and Folder Naming

- Folders: kebab-case — `booking-details`, `staff-invite`
- Component files: PascalCase — `SlotPicker.tsx`, `BookingCard.tsx`
- Utility files: camelCase — `slotAvailability.ts`, `supabase-client.ts`
- Type files: camelCase — `index.ts`
- API route files: always `route.ts`
- Server Action files: camelCase — `bookings.ts`, `staff.ts`
- One component per file — never export multiple components from one file
- Index files only in `components/ui/` — never barrel export from other folders

---

## Component Structure

Every component follows this exact order:

```typescript
"use client"; // only if needed

// 1. External imports
import { useState } from "react";
import { Button } from "@/components/ui/button";

// 2. Internal imports
import { SlotPicker } from "@/components/booking/SlotPicker";

// 3. Type definitions
type Props = {
  serviceId: string;
  businessTimezone: string;
};

// 4. Component
export function ComponentName({ serviceId, businessTimezone }: Props) {
  // state
  // derived values
  // handlers
  // return JSX
}
```

- Never use default exports for components — always named exports
- Props type defined directly above the component — not in a separate types file unless shared
- No inline styles — all styling via Tailwind classes using CSS variables from ui-tokens.md

---

## API Route Handlers

```typescript
// app/api/bookings/create/route.ts

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // validate body with Zod
    // call slot validation + insert
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[bookings/create]", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

- Every route handler has a try/catch
- Every route handler validates the request body (Zod) before processing
- Errors are logged with the route path as prefix: `[bookings/create]`
- Always return `{ success: boolean, data?: T, error?: string }`
- Never return raw data without the success wrapper

---

## Server Actions

```typescript
// actions/services.ts

"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase-server";

export async function saveService(input: ServiceFormData) {
  try {
    const supabase = await createSupabaseServer();
    // validate
    // write to DB — RLS scopes to caller's business automatically
    revalidatePath("/dashboard/services");
    return { success: true };
  } catch (error) {
    console.error("[actions/services]", error);
    return { success: false, error: "Failed to save service" };
  }
}
```

- Every Server Action has a try/catch
- Every Server Action returns `{ success: boolean, error?: string }`
- Always call `revalidatePath` after mutations that affect page data
- Never throw from Server Actions — always return the error

---

## Edge Function Code

```typescript
// supabase/functions/create-booking/index.ts

export async function createBooking(
  input: CreateBookingInput,
): Promise<{ success: boolean; booking?: Booking; error?: string }> {
  try {
    // re-validate slot availability
    // insert booking, catch unique constraint violation specifically
    return { success: true, booking };
  } catch (error) {
    console.error("[edge/create-booking]", error);
    return { success: false, error: String(error) };
  }
}
```

- Every Edge Function entry point returns `{ success: boolean, error?: string }`
- Every Edge Function has a try/catch — never let one failure crash the whole invocation
- The reminder batch job processes each booking independently — one failed send must never stop the rest of the batch
- Edge Functions never import from `components/` or `actions/`
- Edge Functions never use React hooks or browser APIs

---

## Supabase Client Usage

```typescript
// Browser context — Client Components only
import { supabase } from "@/lib/supabase-client";

// Server context — Server Components, Route Handlers, Server Actions
import { createSupabaseServer } from "@/lib/supabase-server";
const supabase = await createSupabaseServer();

// Admin context — Edge Functions only, bypasses RLS
import { supabaseAdmin } from "@/lib/supabase-admin";
```

- Never use the browser client in server context
- Never use the server client in browser context
- Never use the admin (service role) client anywhere reachable from the browser
- Always await `createSupabaseServer()` — it reads cookies asynchronously
- Always let RLS scope queries — never treat an application-level `.eq("business_id", ...)` filter as the actual security boundary

---

## Error Handling

- Never use empty catch blocks — always log or handle
- Console errors always include context prefix: `[component/function name]`
- User-facing errors must be human readable — never expose raw error messages or raw Postgres/Stripe error text
- Notification failures go to the `notification_log` table — never silently swallowed, but also never surfaced as raw errors to the customer
- API route errors return `status: 500` with generic message — never expose internals

---

## Notification Types

All notifications must use these exact `type` values in `notification_log`. Never invent new types without adding them here first.

| Type | When | Recipient |
|---|---|---|
| `booking_confirmed` | Booking successfully created | Customer + staff/owner |
| `booking_cancelled` | Booking cancelled by either side | The other party |
| `booking_rescheduled` | Booking rescheduled by either side | The other party |
| `staff_invited` | Owner sends a staff invite | Invitee |
| `reminder_sent` | ~24h before appointment, via cron | Customer |

These five types are the only entries in this project. Do not add more without updating this list first.

---

## Environment Variables

All environment variables defined in `.env.local` for development. Never hardcode any key, URL, or secret anywhere in the codebase.

| Variable | Used In |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | lib/supabase-client.ts, lib/supabase-server.ts |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | lib/supabase-client.ts, lib/supabase-server.ts |
| `SUPABASE_SERVICE_ROLE_KEY` | lib/supabase-admin.ts (Edge Functions only) |
| `STRIPE_SECRET_KEY` | actions/billing.ts |
| `STRIPE_WEBHOOK_SECRET` | supabase/functions/stripe-webhook |
| `STRIPE_PRO_PRICE_ID` | actions/billing.ts |
| `RESEND_API_KEY` | lib/resend.ts |
| `NEXT_PUBLIC_APP_URL` | actions/billing.ts, email templates |

`NEXT_PUBLIC_` prefix means the variable is exposed to the browser. Never add `NEXT_PUBLIC_` to secret keys — most notably `SUPABASE_SERVICE_ROLE_KEY` and `STRIPE_SECRET_KEY`.

---

## Scheduling Constants

Booking-critical constants are defined once. Never hardcode these values anywhere else.

```typescript
// lib/constants.ts
export const BUFFER_MINUTES_DEFAULT = 10; // gap enforced between bookings if business doesn't override
export const MIN_LEAD_TIME_MINUTES = 60;  // bookings must be made at least 1 hour in advance
export const REMINDER_WINDOW_HOURS = 24;  // reminder fires ~24h before appointment
export const INVITE_TOKEN_EXPIRY_DAYS = 7;
```

Import and use these everywhere the value is needed — never re-type `10`, `60`, `24`, or `7` inline.

---

## Import Aliases

Always use the `@/` alias — never use relative imports that go up more than one level.

```typescript
// Correct
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-client";
import { BUFFER_MINUTES_DEFAULT } from "@/lib/constants";

// Never
import { Button } from "../../../components/ui/button";
```

---

## Comments

- No comments explaining what the code does — code must be self-explanatory
- Comments only for why — explaining a non-obvious decision (e.g. why reminder_sent_at is set only after a confirmed send)
- Edge Functions may have a brief comment explaining a Stripe or timezone-conversion strategy
- Never leave TODO comments in committed code

---

## Dependencies

Never install a new package without a clear reason. Before installing anything check:

1. Does shadcn/ui already have this component?
2. Does Next.js already provide this functionality?
3. Is there a simpler native solution?

Approved dependencies for this project:

- `@supabase/ssr` — Supabase client (browser + server)
- `@supabase/supabase-js` — Supabase admin client (Edge Functions)
- `stripe` — Stripe Checkout + webhooks
- `resend` — transactional email
- `date-fns-tz` — timezone conversion for slot calculation and display
- `zod` — schema validation
- `lucide-react` — icons
- `tailwindcss` — styling
- `shadcn/ui` components — UI primitives

Do not install any other packages without updating this list first.
