-- Anonymous posts must show the author's class; a moderator (not a teacher) can see who really wrote them.

alter table requests add column if not exists user_id text;       -- the real author (visible only to moderators)
alter table requests add column if not exists author_class text check (author_class is null or char_length(author_class) between 1 and 20);
alter table feedback add column if not exists author_class text check (author_class is null or char_length(author_class) between 1 and 20);

alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('teacher', 'student', 'moderator'));
