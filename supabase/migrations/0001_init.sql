-- Companies: one row per business using this admin (multi-tenant ready).
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Profiles: links a Supabase auth user to a company and a role.
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid not null references companies (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  full_name text,
  created_at timestamptz not null default now()
);

alter table companies enable row level security;
alter table profiles enable row level security;

create policy "profiles: read own row"
  on profiles for select
  using (id = auth.uid());

create policy "companies: read own company"
  on companies for select
  using (id in (select company_id from profiles where id = auth.uid()));

-- Leads: enquiries coming from the website, phone, WhatsApp, referral, or
-- entered manually. Scoped to a company so each business only ever sees
-- its own data.
create table leads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  first_name text not null,
  last_name text,
  email text,
  phone text,
  address_line1 text,
  address_line2 text,
  city text,
  postcode text,
  source text not null default 'manual'
    check (source in ('website', 'phone', 'whatsapp', 'referral', 'manual')),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table leads enable row level security;

create policy "leads: select within company"
  on leads for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "leads: insert within company"
  on leads for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "leads: update within company"
  on leads for update
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "leads: delete within company"
  on leads for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index leads_company_id_idx on leads (company_id, created_at desc);
