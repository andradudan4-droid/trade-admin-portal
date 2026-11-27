-- Scheduled jobs, shown on the calendar. Linked to a lead where the job
-- came from an enquiry, but not required — an ad-hoc job can be booked
-- directly.
create table jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  lead_id uuid references leads (id) on delete set null,
  title text not null,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint jobs_ends_after_starts check (ends_at >= starts_at)
);

alter table jobs enable row level security;

create policy "jobs: select within company"
  on jobs for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "jobs: insert within company"
  on jobs for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "jobs: update within company"
  on jobs for update
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "jobs: delete within company"
  on jobs for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index jobs_company_id_starts_at_idx on jobs (company_id, starts_at);

-- A secret, unguessable token per company for the read-only calendar
-- subscription feed (Google/Apple/Outlook "subscribe by URL"). Not a
-- login credential, just enough entropy that the feed can't be guessed.
alter table companies add column calendar_feed_token uuid not null default gen_random_uuid();
