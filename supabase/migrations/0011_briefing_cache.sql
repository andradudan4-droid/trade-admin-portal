-- Cache the AI daily briefing per company so it's generated once a day,
-- not on every dashboard load — the free Gemini tier caps at 20 requests/day
-- total, shared with the Estimator, so regenerating on every page view
-- burns through the quota almost immediately.
alter table companies add column if not exists daily_briefing text;
alter table companies add column if not exists daily_briefing_date date;
