-- Classroom app: classes, student requests, live understanding meter, lesson feedback.

create table if not exists classes (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 80),
  teacher_name text not null check (char_length(teacher_name) between 1 and 80),
  pulse_reset_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Requests / needs from students; the teacher can reply.
create table if not exists requests (
  id bigint generated always as identity primary key,
  class_id bigint not null references classes(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  author text check (author is null or char_length(author) between 1 and 80), -- null = anonymous
  me_too integer not null default 0,
  reply text check (reply is null or char_length(reply) between 1 and 300),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists requests_class_idx on requests (class_id, created_at desc);

-- One click on the live understanding meter.
create table if not exists pulses (
  id bigint generated always as identity primary key,
  class_id bigint not null references classes(id) on delete cascade,
  kind text not null check (kind in ('got_it', 'lost', 'too_fast', 'need_break')),
  created_at timestamptz not null default now()
);
create index if not exists pulses_class_idx on pulses (class_id, created_at desc);

-- End-of-lesson feedback.
create table if not exists feedback (
  id bigint generated always as identity primary key,
  class_id bigint not null references classes(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists feedback_class_idx on feedback (class_id, created_at desc);
