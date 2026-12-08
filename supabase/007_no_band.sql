-- 007: pengganti dumbbell untuk gerakan band (dipakai bila user tidak punya band). Jalankan SETELAH 006.
-- Dihasilkan dari NO_BAND di lib/workout/templates.ts.
insert into exercises (id, name, equipment_type, rep_min, rep_max, is_compound, form_cue) values
  ('f1111111-1111-1111-1111-111111111111','Dumbbell Overhead Tricep Extension','Dumbbell',10,15,false,'Satu dumbbell dipegang dua tangan di belakang kepala. Siku menunjuk ke atas dan tetap diam, turun sampai triceps terasa teregang.'),
  ('f2222222-2222-2222-2222-222222222222','Dumbbell Rear Delt Fly','Dumbbell',12,20,false,'Badan membungkuk ±45°, siku sedikit menekuk. Buka lengan ke samping sampai sejajar bahu, tahan 1 detik, turun pelan.')
on conflict (id) do update set name = excluded.name, rep_min = excluded.rep_min, rep_max = excluded.rep_max,
  is_compound = excluded.is_compound, form_cue = excluded.form_cue;

insert into exercise_muscles (exercise_id, muscle, weight) values
  ('f1111111-1111-1111-1111-111111111111','triceps',1),
  ('f2222222-2222-2222-2222-222222222222','rear_delt',1),
  ('f2222222-2222-2222-2222-222222222222','back',0.5)
on conflict (exercise_id, muscle) do update set weight = excluded.weight;

-- Pull-up tidak lagi menyebut band; versi ringan = negatif pelan.
update exercises set name = 'Pull-up',
  form_cue = 'Tarik dengan siku ke pinggang, turun penuh terkontrol. Belum kuat? Lompat ke atas lalu turun pelan 3–5 detik (negatif).'
where id = 'b1111111-1111-1111-1111-111111111111';
