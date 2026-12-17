-- Demo teachers and classes for other subjects, so a student sees a real timetable:
-- every class name gets maths, English, history and biology beside computer science.
-- These teachers have no password_hash, so nobody can sign in as them.
insert into profiles (user_id, name, role)
select v.user_id, v.name, 'teacher'
from (values
  ('t:ronit', 'רונית לוי'),
  ('t:shira', 'שירה כהן'),
  ('t:avi', 'אבי מזרחי'),
  ('t:dana', 'דנה פרץ')
) as v(user_id, name)
where not exists (select 1 from profiles p where p.user_id = v.user_id);

insert into classes (name, teacher_name, owner_id)
select g.class_name || ' · ' || s.subject, s.teacher_name, s.owner_id
from (values ('י1'), ('י2'), ('יא1'), ('יא3'), ('יב2')) as g(class_name)
cross join (values
  ('מתמטיקה', 'רונית לוי', 't:ronit'),
  ('אנגלית', 'שירה כהן', 't:shira'),
  ('היסטוריה', 'אבי מזרחי', 't:avi'),
  ('ביולוגיה', 'דנה פרץ', 't:dana')
) as s(subject, teacher_name, owner_id)
where not exists (
  select 1 from classes c where c.name = g.class_name || ' · ' || s.subject
);
