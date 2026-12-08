-- 006: finisher core di akhir tiap sesi (perut + kegel). Jalankan SETELAH 005.
-- Dihasilkan dari CORE di lib/workout/templates.ts (exercise_targets punya foreign key ke exercises).
insert into exercises (id, name, equipment_type, rep_min, rep_max, is_compound, form_cue) values
  ('e1111111-1111-1111-1111-111111111111','Reverse Crunch','Bodyweight',10,15,false,'Gulung pinggul ke arah dada, turun pelan 3 detik. Punggung bawah tetap menempel lantai.'),
  ('e2222222-2222-2222-2222-222222222222','Dead Bug','Bodyweight',8,12,false,'Hitungan per sisi. Punggung bawah ditekan ke lantai, lengan dan kaki berlawanan turun pelan sambil buang napas.'),
  ('e3333333-3333-3333-3333-333333333333','Kegel (tahan 5 detik)','Bodyweight',10,10,false,'Kencangkan otot yang dipakai untuk menahan pipis, tahan 5 detik, lepas 5 detik = 1 rep. Perut, paha, dan bokong tetap rileks; napas normal.')
on conflict (id) do update set name = excluded.name, rep_min = excluded.rep_min, rep_max = excluded.rep_max,
  is_compound = excluded.is_compound, form_cue = excluded.form_cue;

insert into exercise_muscles (exercise_id, muscle, weight) values
  ('e1111111-1111-1111-1111-111111111111','abs',1),
  ('e2222222-2222-2222-2222-222222222222','abs',1),
  ('e3333333-3333-3333-3333-333333333333','pelvic_floor',1)
on conflict (exercise_id, muscle) do update set weight = excluded.weight;
