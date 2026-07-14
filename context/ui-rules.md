# UI Rules

Concise rules for building SlotFlow UI. Design assets are available — use them as the source of truth for visual decisions. These rules cover the most important patterns and constraints to keep the UI consistent without over-specifying every detail.

---

## Font

Always import Inter via `next/font/google` in the root layout.

```typescript
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
```

The `--font-sans` variable is already declared in `@theme` in globals.css. Apply the font variable class to the `<html>` tag in root layout. Never use system fonts as the primary font.

---

## Layout

- Page max-width: 1440px, centered
- Main content area padding: 32px on all sides
- Gap between page sections: 24px
- Header height: 64px, full width, white background, padding 0 24px
- All authenticated pages use top navbar only — no sidebar, no drawer
- The public booking page (`/[business-slug]`) uses its own minimal branded header, not the dashboard navbar — max-width 720px, centered, single-column flow

---

## Navbar

Nav items: Dashboard, Calendar, Services, Staff*, Billing* — `*` items hidden entirely (not just disabled) for Staff-role users.

- Active item: `color: #2563EB`, font-weight 500, 14px
- Inactive item: `color: #4A5565`, font-weight 500, 14px
- No underline — active state is color change only
- Navbar always white background, full viewport width

---

## Cards

Every content section lives in a card.

```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 16px
padding: 24px
box-shadow: 0px 1px 3px rgba(0,0,0,0.1), 0px 1px 2px -1px rgba(0,0,0,0.1)
```

Never use colored card backgrounds — always white. Color goes inside cards via badges, status dots, and text, never on the card surface itself.

---

## Typography Hierarchy

Three levels used consistently throughout:

**Section headings** — card titles, page section titles

```
font-size: 16px
font-weight: 600
color: #101828
line-height: 24px
```

**Body / primary content text**

```
font-size: 14px
font-weight: 500
color: #101828
line-height: 20px
```

**Secondary / muted text** — labels, timestamps, subtitles

```
font-size: 12px
font-weight: 400
color: #99A1AF
line-height: 16px
```

Stat numbers on dashboard use 30px / weight 600 / color #101828.

---

## Badges

All badges use `border-radius: 9999px` (pill shape) unless specified otherwise.

```
padding: 2px 8px
font-size: 12px
font-weight: 500
```

**Booking status badges** — the only badges with a fixed color mapping (never invent new colors per-usage):

| Status | Background | Text |
|---|---|---|
| `confirmed` | `#DBEAFE` (info-light) | `#155DFC` (info) |
| `completed` | `#ECFDF5` (success-lightest) | `#009966` (success-darker) |
| `cancelled` | `#FEE2E2` (error-light) | `#EF4444` (error) |
| `no_show` | `#FFEDD5` (warning-light) | `#FF8904` (warning) |
| `pending` (staff invite) | `#F4F5FB` (surface-muted) | `#6A7282` (text-secondary) |

Trend badges on stat cards use `border-radius: 4px` (not pill) with `#ECFDF5` background and `#009966` text.

---

## Buttons

**Primary button:**

```
background: #2563EB
color: #FFFFFF
border-radius: 8px
padding: 8px 16px
font-size: 14px
font-weight: 500
```

**Secondary button:**

```
background: #FFFFFF
border: 1px solid #E5E7EB
color: #101828
border-radius: 8px
padding: 8px 16px
```

**Destructive button** (cancel booking, remove staff):

```
background: #FFFFFF
border: 1px solid #FCA5A5
color: #EF4444
border-radius: 8px
padding: 8px 16px
```

---

## Form Inputs

```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 8px
padding: 8px 12px
font-size: 14px
color: #101828
placeholder color: #99A1AF
focus: ring-1 ring-accent border-accent
```

---

## Table (Bookings List)

- No alternating row colors — white rows only, separated by border
- Row border: `1px solid #E5E7EB` between rows
- Column headers: uppercase, 12px, font-weight 500, color `#6A7282`
- Row text: 14px, color `#101828`
- Hover state: `background: #F9FAFB`

---

## Slot Picker (Public Booking Page)

Grid of tappable time-slot buttons, grouped by morning/afternoon/evening.

```
slot button:
  padding: 8px 16px
  border: 1px solid #E5E7EB
  border-radius: 8px
  font-size: 14px
  color: #101828

slot button (selected):
  background: #2563EB
  border-color: #2563EB
  color: #FFFFFF

slot button (unavailable):
  not rendered — unavailable slots are never shown, never shown-but-disabled
```

Always show the date prominently above the slot grid, in both the business's and (where different) the customer's timezone, to avoid day-boundary confusion.

---

## Calendar Day/Week View (Dashboard)

```
time column width: 64px
hour row height: 48px
grid line: 1px solid #E5E7EB
current time indicator: 2px solid #2563EB, full width of the day column
booking block: background per status color (see Badges table), border-radius 6px, padding 4px 8px
```

---

## Empty States

Every section that can be empty must have an empty state. Keep it minimal:

- Short descriptive text in `color: #99A1AF`
- Optional icon above text
- CTA button if there's a logical next action (e.g. "No services yet" → Add Service button)

---

## Tailwind v4 Note

This project uses Tailwind v4. Tokens are defined with `@theme` in globals.css — no `tailwind.config.ts` needed. Never define colors in a config file. Always use `@theme` for new tokens.

---

## Do Nots

- Never use Tailwind's built-in color classes (`bg-blue-500`, `text-gray-600`) — use project tokens only
- Never define colors in `tailwind.config.ts` — use `@theme` in globals.css
- Never add gradients to card backgrounds
- Never use more than one font weight in a single UI element
- Never show raw error messages to users — always show human readable text
- Never stack more than 2 levels of border radius inside each other
- Never use `position: fixed` for UI elements — use normal flow layout
- Never render an unavailable slot as a disabled button on the public booking page — omit it entirely
- Never show a time without its date on the public booking page or confirmation email
