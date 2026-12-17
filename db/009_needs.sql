-- Feedback becomes constructive: students pick what would help them understand better
-- (instead of a rating / "good or not"). Old rows keep their data.
alter table feedback alter column rating drop not null;
alter table feedback add column if not exists needs text[] not null default '{}';
