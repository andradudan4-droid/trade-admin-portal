-- Expense receipts, captured by photo and OCR'd. A job_id link is
-- optional — not every receipt (e.g. general tools) ties to one job.
create table receipts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  job_id uuid references jobs (id) on delete set null,
  vendor text,
  receipt_date date,
  amount numeric(10, 2),
  vat_amount numeric(10, 2),
  category text not null default 'other'
    check (category in ('materials', 'fuel', 'tools', 'subsistence', 'other')),
  notes text,
  image_path text not null,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'confirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table receipts enable row level security;

create policy "receipts: select within company"
  on receipts for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "receipts: insert within company"
  on receipts for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "receipts: update within company"
  on receipts for update
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "receipts: delete within company"
  on receipts for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index receipts_company_id_idx on receipts (company_id, receipt_date desc);

-- Private storage bucket for the receipt photos themselves. Objects are
-- stored as "<company_id>/<uuid>.<ext>" so the folder-name policy below
-- can scope access per company.
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy "receipt photos: select within company"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );

create policy "receipt photos: insert within company"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );

create policy "receipt photos: delete within company"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );
