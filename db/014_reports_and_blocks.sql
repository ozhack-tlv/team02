create table if not exists reports (
  id serial primary key,
  kind text not null check (kind in ('feedback', 'request')),
  item_id int not null,
  class_id int not null references classes(id) on delete cascade,
  reporter_id text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (kind, item_id, reporter_id)
);

create table if not exists write_blocks (
  user_id text primary key,
  until timestamptz not null
);
