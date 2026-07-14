# UI Tokens

Design tokens for SlotFlow. All colors, typography, spacing, and component values extracted from the delivered design. Use these exact values throughout the codebase — never hardcode colors or use raw Tailwind color classes in components.

---

## How to Use

This project uses **Tailwind CSS v4**. All design tokens are defined using the `@theme` directive in `app/globals.css`. No `tailwind.config.ts` needed for colors or tokens.

Tailwind v4 automatically generates utility classes from `@theme` variables:

- `--color-accent` → `bg-accent`, `text-accent`, `border-accent`
- `--color-surface` → `bg-surface`, `text-surface`, `border-surface`

```tsx
// Correct — uses generated utility classes
className="bg-surface text-text-primary border-border"

// Also correct — references CSS variable directly
style={{ color: 'var(--color-text-primary)' }}

// Never — hardcoded hex values
className="bg-[#F6F7FB] text-[#101828]"

// Never — raw Tailwind color classes
className="bg-blue-500 text-gray-600"
```

---

## globals.css — Complete Token Definition

```css
@import "tailwindcss";

@theme {
  /* Font */
  --font-sans: "Inter", sans-serif;

  /* Page and surface backgrounds */
  --color-background: #f6f7fb;
  --color-surface: #ffffff;
  --color-surface-secondary: #f9fafb;
  --color-surface-tertiary: #f2f5f7;
  --color-surface-muted: #f4f5fb;

  /* Borders */
  --color-border: #e5e7eb;
  --color-border-light: #eceef1;
  --color-border-muted: #dfe1e7;

  /* Text */
  --color-text-primary: #101828;
  --color-text-secondary: #6a7282;
  --color-text-muted: #99a1af;
  --color-text-dark: #364153;
  --color-text-darker: #36394a;
  --color-text-darkest: #111827;
  --color-text-black: #131316;

  /* Primary accent — blue */
  --color-accent: #2563eb;
  --color-accent-dark: #1d4ed8;
  --color-accent-light: #dbeafe;
  --color-accent-muted: #eff6ff;
  --color-accent-foreground: #ffffff;

  /* Success — green (completed bookings, confirmations) */
  --color-success: #10b981;
  --color-success-alt: #00bc7d;
  --color-success-dark: #007a55;
  --color-success-darker: #009966;
  --color-success-light: #d0fae5;
  --color-success-lightest: #ecfdf5;
  --color-success-foreground: #007a55;

  /* Info — blue (confirmed bookings, informational) */
  --color-info: #61a8ff;
  --color-info-dark: #155dfc;
  --color-info-medium: #2b7fff;
  --color-info-light: #dbeafe;
  --color-info-lightest: #eff6ff;
  --color-info-foreground: #155dfc;

  /* Warning — orange (no-shows, plan-limit prompts, payment past due) */
  --color-warning: #ff8904;
  --color-warning-light: #ffedd5;
  --color-warning-foreground: #9a3412;

  /* Error — red (cancellations, destructive actions, failures) */
  --color-error: #ef4444;
  --color-error-light: #fee2e2;
  --color-error-foreground: #ffffff;

  /* Google OAuth brand */
  --color-google: #4285f4;

  /* Dark overlays */
  --color-overlay: #111827;
  --color-overlay-dark: #131316;

  /* Border radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;
}
```

Tailwind v4 generates utility classes automatically from every `--color-*` token above:

- `bg-accent`, `text-accent`, `border-accent`
- `bg-surface`, `text-surface-secondary`
- `bg-success-light`, `text-text-muted`
- etc.

---

## Color Usage Guide

### Page Layout

| Element | Token |
|---|---|
| Page background | `bg-background` |
| Card / surface | `bg-surface` |
| Secondary surface | `bg-surface-secondary` |
| Default border | `border-border` |
| Light border | `border-border-light` |

### Typography

| Element | Token |
|---|---|
| Headings, primary text | `text-text-primary` (#101828) |
| Secondary text, labels | `text-text-secondary` (#6A7282) |
| Placeholder, muted | `text-text-muted` (#99A1AF) |
| Dark labels | `text-text-dark` (#364153) |

### Accent (Primary Blue)

Used for: primary buttons, active nav items, selected slot in the slot picker, current-time indicator on the calendar, focus rings

| Element | Token |
|---|---|
| Button background | `bg-accent` |
| Button text | `text-accent-foreground` |
| Light badge background | `bg-accent-light` |
| Subtle background | `bg-accent-muted` |

### Booking Status Colors

Every booking status maps to exactly one color pair — never invent a new mapping per screen:

| Status | Background | Text |
|---|---|---|
| `confirmed` | `bg-info-light` | `text-info-foreground` |
| `completed` | `bg-success-lightest` | `text-success-foreground` |
| `cancelled` | `bg-error-light` | `text-error` |
| `no_show` | `bg-warning-light` | `text-warning-foreground` |
| `pending` (invite) | `bg-surface-muted` | `text-text-secondary` |

### Plan / Billing Badges

| Status | Background | Text |
|---|---|---|
| Free plan | `bg-surface-secondary` | `text-text-secondary` |
| Pro plan | `bg-accent-light` | `text-accent` |
| Past due | `bg-warning-light` | `text-warning-foreground` |

---

## Typography

| Element | Size | Weight | Line height | Color token |
|---|---|---|---|---|
| Logo text | 19px | 700 | 28px | `text-text-darkest` |
| Stat number | 30px | 600 | 36px | `text-text-primary` |
| Section heading | 16px | 600 | 24px | `text-text-primary` |
| Nav item (active) | 14px | 500 | 20px | `text-accent` |
| Nav item (inactive) | 14px | 500 | 20px | `text-text-dark` |
| Card label | 14px | 500 | 20px | `text-text-secondary` |
| Body / booking row text | 14px | 500 | 20px | `text-text-primary` |
| Trend badge text | 12px | 500 | 16px | `text-success-darker` |
| Timestamp / muted | 12px | 400 | 16px | `text-text-muted` |
| Calendar hour labels | 12px | 400 | 15px | `text-text-muted` |
| Stat subtitle | 12px | 400 | 16px | `text-text-muted` |

Font family: **Inter** — import from Google Fonts or use next/font/google.

---

## Spacing

| Token | Value | Usage |
|---|---|---|
| `gap-1` | 4px | Tight inline gaps |
| `gap-2` | 8px | Badge and tag gaps |
| `gap-3` | 12px | Form field gaps |
| `gap-4` | 16px | Section internal gaps |
| `gap-6` | 24px | Between sections |
| `gap-8` | 32px | Page section gaps |
| `p-4` | 16px | Card padding |
| `p-6` | 24px | Large card padding |
| `px-4 py-2` | 16px / 8px | Button padding |
| `px-3 py-1` | 12px / 4px | Badge padding |

---

## Component Tokens

### Cards

```
background: bg-surface
border: 1px solid var(--border)
border-radius: 16px (rounded-2xl in Tailwind)
padding: 24px (p-6)
box-shadow: 0px 1px 3px rgba(0,0,0,0.1), 0px 1px 2px -1px rgba(0,0,0,0.1)
```

### Buttons

**Primary:**

```
background: bg-accent
text: text-accent-foreground
border-radius: rounded-md
padding: px-4 py-2
font-weight: font-medium
```

**Secondary:**

```
background: bg-surface
border: border border-border
text: text-text-primary
border-radius: rounded-md
padding: px-4 py-2
```

**Destructive:**

```
background: bg-surface
border: border border-error/40
text: text-error
border-radius: rounded-md
padding: px-4 py-2
```

**Ghost:**

```
background: transparent
text: text-text-secondary
hover: hover:bg-surface-secondary
border-radius: rounded-md
```

### Input Fields

```
background: bg-surface
border: border border-border
border-radius: rounded-md
padding: px-3 py-2
text: text-text-primary
placeholder: text-text-muted
focus: ring-1 ring-accent
```

### Badges

```
border-radius: rounded-full
padding: px-2 py-0.5
font-size: text-xs
font-weight: font-medium
```

### Slot Picker Buttons

```
default:
  border: border border-border
  border-radius: rounded-md
  padding: px-4 py-2
  text: text-text-primary

selected:
  background: bg-accent
  border-color: border-accent
  text: text-accent-foreground

unavailable: not rendered, never shown disabled
```

### Trend Badges (stat cards)

```
background: #ECFDF5 (success-lightest)
text color: #009966 (success-darker)
border-radius: 4px (rounded-sm)
padding: 2px 8px
font-size: 12px
font-weight: 500
```

### Activity Dots (Recent Activity Feed)

Each activity type has a specific dot color:

| Activity Type | Outer ring | Inner dot |
|---|---|---|
| Booking confirmed | `#DBEAFE` (info-light) | `#2563EB` (accent) |
| Booking cancelled | `#FEE2E2` (error-light) | `#EF4444` (error) |
| Staff joined | `#D0FAE5` (success-light) | `#00BC7D` (success-alt) |

Dot size: 8px inner, 16px outer with white border.

### Calendar Grid

| Element | Value |
|---|---|
| Time column width | `64px` |
| Hour row height | `48px` |
| Grid line | `1px solid var(--border)` |
| Current time indicator | `2px solid var(--color-accent)` |
| Booking block border-radius | `6px` |

### Logo

```
background: linear-gradient(45deg, #2563EB 0%, #1D4ED8 100%)
border-radius: 10px
size: 36x36px
```

---

## Invariants

- Never use hex values directly in components — always use CSS variables via Tailwind tokens
- Font is Inter — always import via next/font/google, never use a fallback system font
- Never use raw Tailwind color classes like `bg-blue-500` or `text-gray-600` — use project tokens only
- `--accent` (#2563EB) is the only blue used for interactive/brand elements — never use Tailwind's built-in blue scale
- Booking status badges always use the fixed status→color mapping in this file — never a one-off color per screen
- All borders default to `--border` (#E5E7EB) — never use `border-gray-*`
- Unavailable time slots are never rendered as disabled buttons — they are simply omitted from the slot grid
