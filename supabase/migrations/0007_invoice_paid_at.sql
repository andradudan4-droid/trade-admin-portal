-- Tracks when an invoice was actually marked paid, distinct from when it was
-- created — needed to report revenue by the period money actually landed,
-- not the period it was invoiced in.
alter table invoices add column paid_at timestamptz;
