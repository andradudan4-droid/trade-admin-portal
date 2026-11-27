-- Copy this file to supabase/clients/<client-name>/seed.sql, fill in the
-- blanks, and run it once against that client's own fresh Supabase project
-- — after supabase/migrations/ has already been applied there.
--
-- One Supabase project per client. This file is the ONLY place a new
-- client's real business details (name, bank account, address) belong —
-- never in the app code, and never in supabase/migrations/.
do $$
declare
  v_company_id uuid;
  v_user_id uuid;
begin
  select id into v_company_id from companies where name = '<CLIENT COMPANY NAME>';
  if v_company_id is null then
    insert into companies (name) values ('<CLIENT COMPANY NAME>')
    returning id into v_company_id;
  end if;

  -- Create the owner's login first — Supabase dashboard → Authentication →
  -- Add user (or send them a magic link) — then put their email below.
  select id into v_user_id from auth.users where email = '<OWNER EMAIL>';

  if v_user_id is not null then
    insert into profiles (id, company_id, role, full_name)
    values (v_user_id, v_company_id, 'owner', '<OWNER FULL NAME>')
    on conflict (id) do update set company_id = excluded.company_id;
  end if;
end $$;

update companies
set
  owner_name = '<OWNER FULL NAME>',
  registration_number = '<COMPANIES HOUSE NUMBER, IF ANY>',
  phone = '<PHONE>',
  email = '<BUSINESS EMAIL>',
  address_line1 = '<ADDRESS LINE 1>',
  address_line2 = '<ADDRESS LINE 2>',
  city = '<CITY>',
  postcode = '<POSTCODE>',
  bank_name = '<BANK NAME>',
  bank_account_name = '<BANK ACCOUNT NAME>',
  bank_account_number = '<BANK ACCOUNT NUMBER>',
  bank_sort_code = '<SORT CODE>'
where name = '<CLIENT COMPANY NAME>';
