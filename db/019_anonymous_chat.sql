-- A student can keep two private conversations with the teacher in a class:
-- one with their name, and one where the teacher sees only the class.
alter table chat_threads add column if not exists anonymous boolean not null default false;

drop index if exists chat_threads_user_idx;
create unique index if not exists chat_threads_user_anon_idx
  on chat_threads (class_id, user_id, anonymous);
