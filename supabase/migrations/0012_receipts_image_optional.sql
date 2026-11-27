-- Manual receipt entry (no photo) is a legitimate real-world path — allow it.
alter table receipts alter column image_path drop not null;
