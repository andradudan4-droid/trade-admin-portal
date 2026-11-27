# Setting up a new client

This app is a template: one client = one clone, each fully isolated (own
Supabase project, own Vercel deployment, own domain). Nothing about a
specific business lives in the code — only in that client's own Supabase
project and `supabase/clients/<name>/seed.sql`. Follow this checklist top to
bottom for every new client, including the very first one (AU Decorating).

## 1. Supabase project

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
   Name it after the client (e.g. `au-decorating`).
2. Once it's up, open the **SQL Editor** and run every file in
   `supabase/migrations/` **in order** (0001, 0003, 0004, …). These are
   schema-only — safe to run unchanged for any client.
3. **Authentication → Add user** — create the login for the business owner
   (their real email; Supabase emails them to set a password, or use a
   magic link instead — never type a password in for them).
4. Copy `supabase/clients/TEMPLATE.sql` to `supabase/clients/<client-name>/seed.sql`,
   fill in the client's real name, address, and bank details, and run it in
   the SQL Editor. This is the one file allowed to contain a client's real
   business data.
5. **Project Settings → API** — copy the Project URL, anon key, and
   `service_role` key. You'll need these for step 3 below.
   The `service_role` key bypasses row-level security — it's used
   server-side only (never in a client-visible env var) and must never be
   committed to git or pasted into a browser form.

## 2. Client-facing services

- **Resend** ([resend.com](https://resend.com)) — a sending domain for the
  client's own email address (e.g. `owner@yourcompany.co.uk`), so invoices
  and payment chasers come from their business, not yours. Grab the API key.
- **Gemini API key** ([aistudio.google.com/apikey](https://aistudio.google.com/apikey))
  — powers receipt OCR and the AI estimator. One key can be reused across
  clients if you're comfortable with shared usage/billing, or issue a
  separate one per client for isolated cost tracking.
- **Leads webhook secret** — any long random string, only needed if the
  client has a website contact form wired to `/api/leads/webhook`. Generate
  with `openssl rand -hex 32`.

## 3. Deploy to Vercel

1. Push this codebase to a **new GitHub repo** for the client (don't reuse
   AU Decorating's repo — separate repos keep deploys and history isolated
   per client).
2. [vercel.com/new](https://vercel.com/new) → import that repo.
3. Add environment variables (Vercel dashboard → Settings → Environment
   Variables — paste these there yourself, not through me):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `GEMINI_API_KEY`
   - `LEADS_WEBHOOK_SECRET` (if used)
4. Deploy. Vercel gives you a `*.vercel.app` URL immediately — good enough
   to test on a phone before buying a domain.
5. **Settings → Domains** — add the client's real domain once they're happy
   with it, and update DNS at their registrar.

## 4. Install it on the owner's phone

Open the deployed URL on their phone, then:

- **iPhone (Safari)**: Share icon → **Add to Home Screen**.
- **Android (Chrome)**: ⋮ menu → **Add to Home screen** / **Install app**.

It launches full-screen with no browser bar, exactly like a native app —
this is the PWA setup wired into `src/app/layout.tsx` and
`public/manifest.webmanifest`.

## Why clone-per-client instead of one shared multi-tenant app

The database schema already supports multiple companies under one
Supabase project (every table is scoped by `company_id`, enforced by RLS).
Clone-per-client is still the better fit at this scale: a bug or incident on
one client's project can never touch another's data, each client's costs
and usage are visible separately, and a client can be handed off, billed, or
shut down independently. Revisit this if you're running many dozens of
clients and the manual setup above becomes the bottleneck — at that point,
a single shared deployment with a login-time company lookup is the next
architecture, but it needs its own design pass (tenant switching, per-tenant
rate limits, etc.) rather than being bolted on.
