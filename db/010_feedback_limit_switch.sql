-- The "one message per teacher per day" limit becomes a switch (app_settings.feedback_daily_limit = 'on' | 'off').
-- It is OFF for now so the team can try things out.
drop index if exists feedback_one_per_day;

insert into app_settings (key, value) values ('feedback_daily_limit', 'off')
on conflict (key) do update set value = 'off';
