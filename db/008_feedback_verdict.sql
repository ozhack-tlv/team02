-- Feedback: was the lesson good or not (the "why" goes in the existing comment column).
alter table feedback add column if not exists verdict text check (verdict is null or verdict in ('good', 'bad'));
