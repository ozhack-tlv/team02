-- Five demo ("decoy") students with Israeli names, in different classes.
insert into profiles (user_id, name, role, class) values
  ('s:נועה', 'נועה', 'student', 'י1'),
  ('s:איתי', 'איתי', 'student', 'י2'),
  ('s:מיכל', 'מיכל', 'student', 'יא1'),
  ('s:דניאל', 'דניאל', 'student', 'יא3'),
  ('s:יובל', 'יובל', 'student', 'יב2')
on conflict (user_id) do nothing;
