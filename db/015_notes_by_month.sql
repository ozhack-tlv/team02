alter table teacher_notes add column if not exists month text;
update teacher_notes set month = to_char(updated_at at time zone 'Asia/Jerusalem', 'YYYY-MM') where month is null;
alter table teacher_notes alter column month set not null;
alter table teacher_notes drop constraint if exists teacher_notes_pkey;
alter table teacher_notes add primary key (class_id, user_id, month);
