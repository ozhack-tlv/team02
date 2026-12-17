-- Accounts: roles, teacher signup code, class owners, one feedback per day, chat tied to users.
-- Users themselves live in Neon Auth (schema neon_auth); here we only keep each user's role.

create table if not exists app_settings (
  key text primary key,
  value text not null
);
-- A random code generated inside the database (never written in source code).
-- Teachers must enter it when they sign up.
insert into app_settings (key, value)
values ('teacher_signup_code', upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)))
on conflict (key) do nothing;

create table if not exists profiles (
  user_id text primary key,
  email text not null,
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (role in ('teacher', 'student')),
  created_at timestamptz not null default now()
);

-- Remove the test data created before accounts existed (classes without an owner).
delete from classes;

alter table classes drop column if exists teacher_code;
alter table classes add column owner_id text not null;

-- Feedback: one per student per teacher per day (Israel time).
alter table feedback add column if not exists user_id text;
alter table feedback add column if not exists teacher_id text;
alter table feedback add column if not exists day date not null default ((now() at time zone 'Asia/Jerusalem')::date);
create unique index if not exists feedback_one_per_day on feedback (user_id, teacher_id, day);

-- Chat: one private thread per student (user) per class.
alter table chat_threads drop column if exists token;
alter table chat_threads add column user_id text not null;
create unique index if not exists chat_threads_user_idx on chat_threads (class_id, user_id);
