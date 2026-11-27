-- Real company/invoicing details, editable from Settings, so nothing
-- about the business (address, bank details, etc.) is hardcoded in code.
alter table companies
  add column owner_name text,
  add column registration_number text,
  add column phone text,
  add column email text,
  add column address_line1 text,
  add column address_line2 text,
  add column city text,
  add column postcode text,
  add column bank_name text,
  add column bank_account_name text,
  add column bank_account_number text,
  add column bank_sort_code text;

alter table companies enable row level security;

create policy "companies: update own company"
  on companies for update
  using (id in (select company_id from profiles where id = auth.uid()));

-- Seeding a specific company's real details (name, bank account, address)
-- happens per-client in supabase/clients/<client>/seed.sql, never here —
-- this file is schema only, so every new client can run it as-is.

-- When the job actually starts (distinct from the invoice date), shown
-- on the invoice the same way the business's existing paper invoices do.
alter table invoices add column job_start_date date;
