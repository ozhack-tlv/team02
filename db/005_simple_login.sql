-- Simple login: students enter a name + the shared student code; teachers have ready-made accounts.
-- (No secrets here: the student code and the teacher passwords are stored by a one-off script, hashed.)

delete from profiles; -- accounts from the email-signup experiment
alter table profiles drop column if exists email;
alter table profiles add column if not exists username text;       -- teachers only
alter table profiles add column if not exists password_hash text;  -- teachers only
create unique index if not exists profiles_username_idx on profiles (username) where username is not null;

delete from app_settings where key = 'teacher_signup_code';
