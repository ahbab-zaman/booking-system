# Memory — 1.2 Auth (Sign Up / Log In)

Last updated: 2026-07-14

## What was built

- `src/app/(auth)/login/page.tsx` — email/password sign-in form + Google OAuth button, error handling, links to signup
- `src/app/(auth)/signup/page.tsx` — email/password sign-up with confirm + Google OAuth, "check your email" success state, links to login
- `src/app/(auth)/layout.tsx` — centered minimal layout for auth pages (no dashboard nav)
- `src/app/auth/callback/route.ts` — OAuth callback, exchanges code for session via `exchangeCodeForSession`
- `src/actions/auth.ts` — Server Actions: `signIn`, `signUp`, `signOut` — each returns `{ success, error }`, uses `redirect()` outside try/catch
- `middleware.ts` — guards `/dashboard/*` and `/onboarding`, redirects logged-in users off `/login`/`/signup`, uses `@supabase/ssr` v0.12 cookie pattern

## Decisions made

- Auth forms use native HTML elements with project design tokens (no shadcn/ui installed yet). Google SVG icon inlined to avoid extra dependency
- `signIn`/`signUp` server actions put `redirect()` _outside_ the try/catch block (Next.js redirect throws a special error, so it must come after safe-return)
- Middleware uses the locked `supabaseResponse` pattern (set `supabaseResponse = NextResponse.next()` inside `setAll`, return it at the end) to ensure cookies are properly persisted
- Google OAuth uses the browser client (`supabase.auth.signInWithOAuth`), not a Server Action — OAuth needs a browser redirect flow

## Problems solved

- Unused `router` import in login page caused lint warning — removed
- `useActionState` not used (React 19 API is stable but not needed for this simple form pattern — plain `useState` + `FormData` is simpler)

## Current state

- Login page at `/login` — email/password form submits to `signIn` action, on success redirects to `/`; Google OAuth button triggers `signInWithOAuth`
- Signup page at `/signup` — email/password with confirm, submits to `signUp`; shows "check your email" on success (for email confirmation); Google OAuth works same as login
- Middleware actively protects `/dashboard/*` and `/onboarding` — unauthenticated users redirected to `/login`
- Middleware redirects authenticated users away from `/login` and `/signup` to `/`
- `/auth/callback` route handles OAuth code exchange
- Build and lint pass clean (0 errors, 0 warnings)

## Next session starts with

**1.3 Business Creation (Onboarding)** — build `src/app/onboarding/page.tsx`:
- Form: business name, slug (with live uniqueness validation), timezone dropdown, logo upload
- Server Action to create `businesses` row + auto-create owner `staff` row
- Redirect to `/dashboard` on success

The Supabase DB tables (`businesses`, `staff`) don't exist yet in the Supabase project — the next session may need to create initial migrations or handle the missing-table error gracefully with a note to push migrations first.

## Open questions

- None
