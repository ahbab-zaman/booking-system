# Library Docs

Project-specific usage patterns for every third party library in this project. This file only covers how we use each library in this specific project — rules, patterns, and constraints specific to SlotFlow.

Read the relevant section before implementing any feature that touches these libraries.

---

## Before Using Any Library

Before implementing any feature that uses a third party library:

1. **Check AGENTS.md** at the project root — it lists every skill installed for this project and how to use them. Skills contain up-to-date API documentation, usage patterns, and best practices specific to this codebase.

2. **Check if an MCP server is configured** for that library. Some tools have MCP servers that give the AI agent direct access to documentation, logs, and debugging tools. If an MCP server is available — use it before falling back to general knowledge.

3. **Read this file** for project-specific patterns that override general library knowledge.

The order of authority is:

```
MCP server (real-time docs) → Skills via AGENTS.md → This file (project rules) → General training knowledge
```

Never rely on general training knowledge alone for library APIs — they change frequently and training data may be outdated.

---

## Supabase

**Check first:** Check AGENTS.md for an installed Supabase skill. If a Supabase MCP server is configured — use it. The skill/MCP will have the latest API patterns.

### Client vs Server

Two separate instances — never mix them:

```typescript
// lib/supabase-client.ts — browser context only
import { createBrowserClient } from "@supabase/ssr";

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
```

```typescript
// lib/supabase-server.ts — server context only
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const createSupabaseServer = async () => {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        },
      },
    },
  );
};
```

```typescript
// lib/supabase-admin.ts — Edge Functions / server-only, bypasses RLS
// Never import into any Client Component or expose this key to the browser
import { createClient } from "@supabase/supabase-js";

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);
```

**Rules:**

- Browser client — Client Components, browser-side auth state, Realtime subscriptions
- Server client — Server Components, API routes, Server Actions
- Admin client (service role) — Edge Functions only, for operations that must bypass RLS (e.g. looking up a booking by `cancel_token` for an anonymous customer, or the Stripe webhook writing to `subscriptions`)
- Never use the browser client in server context, and never use the admin client anywhere reachable from the browser

---

### Auth

```typescript
// Get current user in server context
const supabase = await createSupabaseServer();
const {
  data: { user },
  error,
} = await supabase.auth.getUser();
if (!user) redirect("/login");
```

---

### DB Queries

```typescript
// Read — always scoped to the caller's business via RLS
const { data, error } = await supabase
  .from("bookings")
  .select("*")
  .eq("business_id", businessId)
  .order("start_time", { ascending: true });

// Insert
const { data, error } = await supabase
  .from("bookings")
  .insert({ business_id, staff_id, service_id, customer_name, customer_email, start_time, end_time })
  .select()
  .single();

// Update — never trust a business_id from the client; RLS re-derives it
const { error } = await supabase
  .from("bookings")
  .update({ status: "cancelled" })
  .eq("id", bookingId);
```

**Rules:**

- Always let RLS do the tenant filtering — never rely on `.eq("business_id", ...)` alone as the security boundary, it's a query optimization, not the security control
- Always handle the `error` return — never assume success
- Use `.single()` when expecting exactly one row
- Public/anonymous reads go through the `public_booking_data` view or RPC — never query `bookings`, `staff`, or `subscriptions` directly from anonymous context

---

### Storage

```typescript
// Upload business logo
const { data, error } = await supabase.storage
  .from("business-logos")
  .upload(`${businessId}/logo.png`, fileBuffer, {
    contentType: "image/png",
    upsert: true,
  });

// Get public URL
const { data } = supabase.storage
  .from("business-logos")
  .getPublicUrl(`${businessId}/logo.png`);

const url = data.publicUrl;
```

**Rules:**

- Always use `upsert: true` for logo uploads — overwrites the existing file
- Always save the public URL back to the `businesses` row after upload
- Never write files to disk — always upload the buffer directly to storage

---

### Realtime

```typescript
// Client Component only
useEffect(() => {
  const channel = supabase
    .channel(`bookings-${businessId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "bookings", filter: `business_id=eq.${businessId}` },
      (payload) => {
        // append new booking to dashboard state
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [businessId]);
```

**Rules:**

- Always filter the channel by `business_id` server-side via the `filter` option — never subscribe to the whole table and filter client-side
- Always clean up the channel on unmount
- Only the `bookings` table has a Realtime subscription in v1

---

## Stripe

**Check first:** Check AGENTS.md for an installed Stripe skill. If a Stripe MCP server is configured — use it.

### Checkout Session

```typescript
// actions/billing.ts
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const session = await stripe.checkout.sessions.create({
  mode: "subscription",
  customer_email: ownerEmail,
  line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
  metadata: { business_id: businessId },
  success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing?success=true`,
  cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing`,
});
```

### Webhook Handler (Edge Function)

```typescript
const sig = req.headers.get("stripe-signature")!;
const event = stripe.webhooks.constructEvent(
  await req.text(),
  sig,
  process.env.STRIPE_WEBHOOK_SECRET!,
);

// Idempotency check — always first
const { data: existing } = await supabaseAdmin
  .from("processed_webhook_events")
  .select("id")
  .eq("stripe_event_id", event.id)
  .maybeSingle();

if (existing) {
  return new Response("already processed", { status: 200 });
}

switch (event.type) {
  case "checkout.session.completed":
  case "invoice.payment_succeeded":
  case "invoice.payment_failed":
  case "customer.subscription.updated":
  case "customer.subscription.deleted":
    // update subscriptions table
    break;
}

await supabaseAdmin
  .from("processed_webhook_events")
  .insert({ stripe_event_id: event.id });
```

**Rules:**

- Never trust the Checkout redirect as proof of payment — the webhook is the only source of truth for billing state
- Always verify the Stripe signature (`stripe.webhooks.constructEvent`) before trusting any payload — never skip this even in development
- Always check `processed_webhook_events` before applying any update, and always insert the event ID after successful processing — Stripe can and will deliver the same event more than once
- Handle at minimum: `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted` — never only the "success" event
- `business_id` always travels in Checkout session `metadata` — never re-derive it by matching on customer email

---

## Resend (Transactional Email)

**Check first:** Check AGENTS.md for an installed Resend skill.

### Sending an Email

```typescript
// lib/resend.ts
import { Resend } from "resend";
export const resend = new Resend(process.env.RESEND_API_KEY!);

export async function sendBookingConfirmation(booking: Booking) {
  try {
    await resend.emails.send({
      from: "bookings@slotflow.app",
      to: booking.customer_email,
      subject: `Booking confirmed — ${booking.serviceName}`,
      react: BookingConfirmationEmail({ booking }),
    });

    await supabaseAdmin.from("notification_log").insert({
      booking_id: booking.id,
      type: "booking_confirmed",
      status: "sent",
      sent_at: new Date().toISOString(),
    });
  } catch (error) {
    await supabaseAdmin.from("notification_log").insert({
      booking_id: booking.id,
      type: "booking_confirmed",
      status: "failed",
      error_message: String(error),
    });
  }
}
```

**Rules:**

- Every send is wrapped in try/catch — a failed email must never crash the booking flow or the reminder batch job
- Every send, successful or failed, writes a row to `notification_log`
- Event-triggered emails (confirmation, cancellation, reschedule, invite) send synchronously right after the triggering DB write succeeds
- Time-triggered emails (reminders) are handled by the scheduled job in the pg_cron section below — never sent synchronously

---

## Timezone Handling

**Check first:** Check AGENTS.md for an installed timezone/date library skill (e.g. `date-fns-tz` or `luxon`). Timezone math is easy to get subtly wrong from general knowledge — always verify current API against the installed library's docs.

### Resolving a Weekly Template to a Specific Date

```typescript
import { fromZonedTime, toZonedTime, format } from "date-fns-tz";

// availability.start_time = "09:00", business.timezone = "America/New_York"
function resolveSlotToUTC(dateStr: string, timeStr: string, businessTz: string): Date {
  const localDateTime = `${dateStr}T${timeStr}:00`;
  return fromZonedTime(localDateTime, businessTz); // → UTC Date
}

// Displaying a UTC slot in the customer's local time
function formatForCustomer(utcDate: Date, customerTz: string): string {
  const zoned = toZonedTime(utcDate, customerTz);
  return format(zoned, "EEEE, MMM d 'at' h:mm a", { timeZone: customerTz });
}
```

**Rules:**

- Every stored timestamp is UTC — no exceptions
- `availability` and `time_off` are always interpreted using `businesses.timezone`, never the server's timezone or a browser-detected timezone
- Always format customer-facing times with the full date included, not just the time — prevents day-boundary confusion across timezones
- Any change to slot calculation or display formatting must be manually re-tested across a DST transition date before merging

---

## pg_cron + Edge Functions (Scheduled Reminders)

**Check first:** Check AGENTS.md for an installed Supabase Edge Functions / pg_cron skill.

### Cron Setup

```sql
select cron.schedule(
  'send-reminders-job',
  '*/10 * * * *', -- every 10 minutes
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.settings.service_role_key'))
  );
  $$
);
```

### Edge Function Logic

```typescript
// supabase/functions/send-reminders/index.ts
const now = new Date();
const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

const { data: dueBookings } = await supabaseAdmin
  .from("bookings")
  .select("*")
  .eq("status", "confirmed")
  .is("reminder_sent_at", null)
  .lte("start_time", windowEnd.toISOString())
  .gte("start_time", now.toISOString());

for (const booking of dueBookings ?? []) {
  try {
    await sendReminderEmail(booking);
    await supabaseAdmin
      .from("bookings")
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq("id", booking.id);
  } catch (error) {
    // log to notification_log, do not set reminder_sent_at — eligible for retry next run
    console.error("[send-reminders]", booking.id, error);
  }
}
```

**Rules:**

- Run on a short recurring interval (5–15 min) rather than trying to schedule a single precise send — simpler and more robust, trades slight timing imprecision for reliability
- `reminder_sent_at` is set only after a confirmed successful send — never before, or a failed send can never be retried
- Each booking's reminder is processed independently inside a try/catch — one failure must never block the rest of the batch
- Cap retries via `notification_log.retry_count` so a permanently invalid email address doesn't retry forever

---

## Zod

**Check first:** Check AGENTS.md for an installed Zod skill if using a newer major version — API can change between versions.

### Request Body Validation

```typescript
import { z } from "zod";

const createBookingSchema = z.object({
  business_id: z.string().uuid(),
  staff_id: z.string().uuid(),
  service_id: z.string().uuid(),
  start_time: z.string().datetime(),
  customer_name: z.string().min(1),
  customer_email: z.string().email(),
  customer_phone: z.string().optional(),
});

const parsed = createBookingSchema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
}
```

**Rules:**

- Every API route handler and Edge Function validates its input with a Zod schema before touching the database
- Never trust `business_id`, `staff_id`, or any identifier from the client body without validating it belongs together (e.g. the `staff_id` actually belongs to the given `business_id`) — schema shape alone isn't authorization
