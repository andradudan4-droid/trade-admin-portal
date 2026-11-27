-- Suppliers turned out not to be the right shape for this app — removed
-- in favour of the Estimator (AI job pricing assistant).
alter table receipts drop column if exists supplier_id;
drop table if exists suppliers cascade;
