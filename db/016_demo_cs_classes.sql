-- Demo classes: real class names, subject computer science, owned by the demo teacher.
insert into classes (name, teacher_name, owner_id)
select v.name, 'yonatan', 't:yonatan'
from (values
  ('י1 · מדעי המחשב'),
  ('י2 · מדעי המחשב'),
  ('יא1 · מדעי המחשב'),
  ('יא3 · מדעי המחשב'),
  ('יב2 · מדעי המחשב')
) as v(name)
where exists (select 1 from profiles where user_id = 't:yonatan')
  and not exists (select 1 from classes c where c.name = v.name);
