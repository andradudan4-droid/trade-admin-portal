# Trade Admin Portal

A mobile-first admin portal for a UK sole-trader/small trade business: invoicing,
HMRC expense tracking, an AI job estimator, a leads pipeline, and job scheduling
with phone calendar sync — all backed by a real Supabase database, not mock data.

Built for one specific client (company details live in Supabase, not in the
code), but the app itself carries no client-specific logic — point it at a
different company's Supabase project and it works for them too. It's also a
PWA: "Add to Home Screen" on a phone installs it full-screen, no App Store
needed. Setting up a new client (their own Supabase project, deployment, and
domain) is a repeatable checklist — see
[`docs/NEW_CLIENT_SETUP.md`](docs/NEW_CLIENT_SETUP.md).

### How to Run

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. (Or double-click `LAUNCH_APP.command`, which
runs on port 3005 instead.)

Requires a `.env.local` with Supabase, Resend, and Gemini credentials — see
`src/lib/supabase/`, `src/lib/resend.ts`, and `src/lib/gemini-chat.ts` for
which environment variables each one expects.

---

### What's real (not a demo)

- **Invoices** — flat-rate, no VAT. Real PDF generation, real email dispatch
  (Resend), a payment-reminder ("Chase Payment") email, and a full send
  history per invoice.
- **Receipts** — snap a photo, and Gemini's vision model reads the merchant,
  date, amount, and HMRC category automatically; manual entry always works
  too. HMRC-ready CSV export.
- **AI Trade Estimator** — a chat grounded in the business's own past
  invoices, with photo/video attachments so it can look at a job.
- **Leads pipeline** — a simple CRM with a status pipeline, one-click convert
  to a draft invoice pre-filled with the lead's details.
- **Job scheduling** — a real jobs table with a subscribable iCal/WebCal feed
  so booked jobs show up on a phone's calendar automatically.
- **Settings** — company details and bank details are editable in-app and
  drive every invoice PDF, email, and CSV export — nothing about the business
  is hardcoded in the source.

### Design

Mobile-first — this is meant to be run from a phone on site, not a desktop.
Dark, gold-accented theme (Tailwind v3), all real-time data from Supabase.
