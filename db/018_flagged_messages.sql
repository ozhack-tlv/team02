-- Messages the respect filter stopped. Kept so the moderator can see what was written.
create table if not exists flagged_messages (
  id serial primary key,
  user_id text not null,
  class_id int references classes(id) on delete set null,
  kind text not null check (kind in ('threat', 'disrespect')),
  text text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists flagged_messages_open_idx on flagged_messages (resolved, created_at desc);
