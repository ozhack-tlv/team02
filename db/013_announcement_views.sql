create table if not exists announcement_views (
  announcement_id int not null references announcements(id) on delete cascade,
  user_id text not null,
  seen_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);
