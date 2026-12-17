create table if not exists teacher_notes (
  class_id int not null references classes(id) on delete cascade,
  user_id text not null,
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table if not exists announcements (
  id serial primary key,
  class_id int not null references classes(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);
create index if not exists announcements_class_idx on announcements (class_id, created_at desc);
