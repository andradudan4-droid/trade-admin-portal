-- Trade suppliers (B&Q, Screwfix, paint merchants, etc). Receipts can
-- optionally link to one for a per-supplier spend rollup.
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  name text not null,
  contact_name text,
  phone text,
  email text,
  address_line1 text,
  city text,
  postcode text,
  account_number text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table suppliers enable row level security;

create policy "suppliers: select within company"
  on suppliers for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "suppliers: insert within company"
  on suppliers for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "suppliers: update within company"
  on suppliers for update
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "suppliers: delete within company"
  on suppliers for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index suppliers_company_id_idx on suppliers (company_id, name);

alter table receipts add column supplier_id uuid references suppliers (id) on delete set null;
