-- Per-company invoice numbering (INV-0001, INV-0002, ...), incremented
-- atomically so two invoices created at once never collide.
alter table companies add column next_invoice_number integer not null default 1;

create table invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  lead_id uuid references leads (id) on delete set null,
  invoice_number text not null,

  -- Snapshot of the customer's details at the time the invoice was
  -- created — invoices shouldn't silently change if the lead record
  -- is edited later.
  customer_name text not null,
  customer_email text,
  customer_address_line1 text,
  customer_address_line2 text,
  customer_city text,
  customer_postcode text,

  line_items jsonb not null default '[]',
  subtotal numeric(10, 2) not null default 0,
  vat_rate numeric(5, 2) not null default 20,
  vat_amount numeric(10, 2) not null default 0,
  total numeric(10, 2) not null default 0,

  status text not null default 'draft'
    check (status in ('draft', 'sent', 'paid', 'void')),
  notes text,
  due_date date,

  stripe_payment_link_id text,
  stripe_payment_link_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (company_id, invoice_number)
);

alter table invoices enable row level security;

create policy "invoices: select within company"
  on invoices for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "invoices: insert within company"
  on invoices for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "invoices: update within company"
  on invoices for update
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "invoices: delete within company"
  on invoices for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index invoices_company_id_idx on invoices (company_id, created_at desc);

-- Every time an invoice email is sent, so the owner can see a full send
-- history per invoice (mirrors the "Emails" log pattern from Flowoo).
create table invoice_emails (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices (id) on delete cascade,
  company_id uuid not null references companies (id) on delete cascade,
  recipient_email text not null,
  resend_message_id text,
  status text not null default 'sent'
    check (status in ('sent', 'failed')),
  created_at timestamptz not null default now()
);

alter table invoice_emails enable row level security;

create policy "invoice_emails: select within company"
  on invoice_emails for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "invoice_emails: insert within company"
  on invoice_emails for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create index invoice_emails_invoice_id_idx on invoice_emails (invoice_id, created_at desc);

-- Atomically claims the next invoice number for a company and returns it
-- formatted, e.g. 'INV-0001'. Called from the server action that creates
-- an invoice so concurrent creates can't collide.
create or replace function claim_next_invoice_number(p_company_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  if not exists (
    select 1 from profiles
    where id = auth.uid() and company_id = p_company_id
  ) then
    raise exception 'Not authorised for company %', p_company_id;
  end if;

  update companies
  set next_invoice_number = next_invoice_number + 1
  where id = p_company_id
  returning next_invoice_number - 1 into v_next;

  if v_next is null then
    raise exception 'Company % not found', p_company_id;
  end if;

  return 'INV-' || lpad(v_next::text, 4, '0');
end;
$$;

revoke all on function claim_next_invoice_number(uuid) from public;
grant execute on function claim_next_invoice_number(uuid) to authenticated;
