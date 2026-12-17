alter table profiles add column if not exists class text;
update profiles set class = 'י1' where role = 'student' and class is null;

alter table pulses drop constraint if exists pulses_kind_check;
update pulses set kind = 'want_practice' where kind = 'need_break';
alter table pulses add constraint pulses_kind_check
  check (kind in ('got_it', 'lost', 'too_fast', 'want_practice'));
