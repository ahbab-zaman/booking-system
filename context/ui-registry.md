# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-rules.md and ui-tokens.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

---

## Components

### `BookingFlow` — `src/components/booking/BookingFlow.tsx`

Orchestrator for the public booking page flow. Manages step state (service → staff → date-slot → contact → confirm). Fetches business services/staff via Supabase RPCs. Submits booking via `create_public_booking` RPC.

### `StepServiceSelect` — `src/components/booking/StepServiceSelect.tsx`

Displays all active services for a business as selectable cards. Shows name, duration, price. Loads data via `get_public_services` RPC.

```
service card (button):
  border: 1px solid var(--color-border)
  border-radius: 8px (rounded-lg)
  padding: 16px (p-4)
  background: var(--color-surface-secondary)
  hover: border-accent, bg-accent-muted
```

### `StepStaffSelect` — `src/components/booking/StepStaffSelect.tsx`

Shows staff members available for a selected service. Includes "Any available" option when multiple staff exist. Shows selected service summary at top. Back button returns to service selection.

### `StepDateSlotPicker` — `src/components/booking/StepDateSlotPicker.tsx`

Simple inline calendar + time slot grid. Calendar navigates month-by-month. Selectable dates are today+. Time slots grouped by morning/afternoon/evening per ui-rules.md. Calls `get_available_slots` RPC for each staff member when staffId is null (Any available).

```
calendar:
  grid: 7 columns
  selected day: bg-accent text-accent-foreground
  today: bg-accent-muted text-accent font-medium
  past/future-month days: text-text-muted, not clickable

slot button (default):
  border: 1px solid var(--color-border)
  border-radius: 8px (rounded-md)
  padding: 8px 16px (px-4 py-2)
  font-size: 14px
  hover: border-accent, bg-accent-muted
```

### `StepContactForm` — `src/components/booking/StepContactForm.tsx`

Contact info form: name (required), email (required), phone (optional). Shows booking summary with service, staff, time converted to business timezone. Submit triggers `create_public_booking` RPC.

```
inputs: per ui-tokens.md Input Fields
button: primary (Confirm booking), secondary (Back)
```

### `BookingConfirmation` — `src/components/booking/BookingConfirmation.tsx`

Post-booking success screen. Shows check icon, confirmation message, booking details in key-value pairs. All times in business timezone._
