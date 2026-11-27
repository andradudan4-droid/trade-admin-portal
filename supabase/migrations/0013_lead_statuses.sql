-- The new UI's pipeline has two extra stages between "contacted" and "won":
-- a scheduled site visit, and a sent quote. Extend the status set to match
-- exactly, rather than lossily mapping "quoted" both ways.
alter table leads drop constraint if exists leads_status_check;
alter table leads add constraint leads_status_check
  check (status in ('new', 'contacted', 'site_visit_scheduled', 'quote_sent', 'won', 'lost'));

update leads set status = 'quote_sent' where status = 'quoted';
