-- A single running chat thread per company: the owner describes a job
-- (with photos/videos of the space) and an AI assistant estimates
-- pricing and materials, grounded in the company's own past invoices.
create table estimator_messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text,
  attachments jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table estimator_messages enable row level security;

create policy "estimator_messages: select within company"
  on estimator_messages for select
  using (company_id in (select company_id from profiles where id = auth.uid()));

create policy "estimator_messages: insert within company"
  on estimator_messages for insert
  with check (company_id in (select company_id from profiles where id = auth.uid()));

create policy "estimator_messages: delete within company"
  on estimator_messages for delete
  using (company_id in (select company_id from profiles where id = auth.uid()));

create index estimator_messages_company_id_idx on estimator_messages (company_id, created_at);

-- Private storage bucket for photos/videos attached to estimator messages.
insert into storage.buckets (id, name, public)
values ('estimator-media', 'estimator-media', false)
on conflict (id) do nothing;

create policy "estimator media: select within company"
  on storage.objects for select
  using (
    bucket_id = 'estimator-media'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );

create policy "estimator media: insert within company"
  on storage.objects for insert
  with check (
    bucket_id = 'estimator-media'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );

create policy "estimator media: delete within company"
  on storage.objects for delete
  using (
    bucket_id = 'estimator-media'
    and (storage.foldername(name))[1] in (
      select company_id::text from profiles where id = auth.uid()
    )
  );
