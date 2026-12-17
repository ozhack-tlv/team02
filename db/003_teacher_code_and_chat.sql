-- Teacher code (protects the teacher pages) and private student-teacher chat.

alter table classes add column if not exists teacher_code text;
update classes set teacher_code = '1234' where teacher_code is null; -- classes created before this file
alter table classes alter column teacher_code set not null;

-- One private conversation per student per class. The token lives in the student's cookie.
create table if not exists chat_threads (
  id bigint generated always as identity primary key,
  class_id bigint not null references classes(id) on delete cascade,
  student_name text not null check (char_length(student_name) between 1 and 80),
  token text not null unique,
  teacher_unread integer not null default 0,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists chat_threads_class_idx on chat_threads (class_id, last_message_at desc);

create table if not exists chat_messages (
  id bigint generated always as identity primary key,
  thread_id bigint not null references chat_threads(id) on delete cascade,
  from_teacher boolean not null,
  text text not null check (char_length(text) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_thread_idx on chat_messages (thread_id, created_at);
