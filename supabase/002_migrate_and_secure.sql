-- 002: backfill data lama, dedupe, index, seed, RLS lengkap. Jalankan SETELAH 001.

-- 1) Backfill kolom baru dari data lama (zona waktu WIB; ganti bila perlu).
update workout_sessions set local_date = (date at time zone 'Asia/Jakarta')::date where local_date is null;
update workout_sessions set session_type = case
  when lower(routine_name) like '%pull%' then 'pull'
  when lower(routine_name) like '%leg%'  then 'legs'
  else 'push' end
where session_type is null;
update workout_sessions set status = 'finished' where is_finished = true and status <> 'finished';

-- (Opsional) RIR lama selalu terisi default 2 oleh versi lama, jadi tidak bisa dipercaya untuk deteksi fatigue.
-- update set_records set rir = null;   -- hapus komentar jika mau mulai bersih

-- 2) Bug lama membuat sesi ganda per hari. Sisakan 1 per hari (utamakan yang selesai), sisanya 'skipped'.
with ranked as (
  select id, row_number() over (
    partition by user_id, local_date
    order by is_finished desc, date desc) as rn
  from workout_sessions where status <> 'skipped'
)
update workout_sessions w set status = 'skipped' from ranked r where w.id = r.id and r.rn > 1;

create unique index if not exists one_session_per_day
  on workout_sessions (user_id, local_date) where status <> 'skipped';

-- 3) Seed/Update katalog latihan (dihasilkan dari lib/workout/templates.ts).
insert into exercises (id, name, equipment_type, rep_min, rep_max, is_compound, form_cue) values
  ('a1111111-1111-1111-1111-111111111111','Dumbbell Floor Press','Dumbbell',8,12,true,'Siku 45°, pause sebentar saat triceps menyentuh lantai.'),
  ('a2222222-2222-2222-2222-222222222222','One-Arm Shoulder Press','Dumbbell',8,12,true,'Rusuk tertutup, jangan melengkung di punggung bawah.'),
  ('a3333333-3333-3333-3333-333333333333','Incline Push-up','Bodyweight',10,15,true,'Badan lurus, turun sampai dada hampir menyentuh.'),
  ('a4444444-4444-4444-4444-444444444444','Band Tricep Extension','Resistance Band',12,20,false,'Siku diam, kunci di akhir gerakan 1 detik.'),
  ('b1111111-1111-1111-1111-111111111111','Pull-up / Band Assisted','Bodyweight',5,10,true,'Tarik dengan siku ke pinggang, turun penuh terkontrol.'),
  ('b2222222-2222-2222-2222-222222222222','One-Arm Dumbbell Row','Dumbbell',8,12,true,'Tarik ke pinggul, bukan ke bahu. Jangan memutar badan.'),
  ('b3333333-3333-3333-3333-333333333333','Resistance Band Face Pull','Resistance Band',12,20,false,'Tarik ke arah wajah, buka siku lebar, tahan 1 detik.'),
  ('b4444444-4444-4444-4444-444444444444','Dumbbell Curl','Dumbbell',8,12,false,'Siku menempel badan, turun 3 detik.'),
  ('c1111111-1111-1111-1111-111111111111','Goblet Squat','Dumbbell',8,12,true,'Dada tegak, lutut searah jari kaki, turun sedalam nyaman.'),
  ('c2222222-2222-2222-2222-222222222222','Bulgarian Split Squat','Dumbbell',8,12,true,'Condong sedikit ke depan, 80% beban di kaki depan.'),
  ('c3333333-3333-3333-3333-333333333333','Romanian Deadlift','Dumbbell',8,12,true,'Pinggul mundur, punggung netral, dumbbell dekat paha.'),
  ('c4444444-4444-4444-4444-444444444444','Glute Bridge','Bodyweight',12,20,false,'Dorong dari tumit, jepit glutes 1 detik di atas.')
on conflict (id) do update set rep_min = excluded.rep_min, rep_max = excluded.rep_max,
  is_compound = excluded.is_compound, form_cue = excluded.form_cue;

insert into exercise_muscles (exercise_id, muscle, weight) values
  ('a1111111-1111-1111-1111-111111111111','chest',1),
  ('a1111111-1111-1111-1111-111111111111','triceps',0.5),
  ('a1111111-1111-1111-1111-111111111111','front_delt',0.5),
  ('a2222222-2222-2222-2222-222222222222','front_delt',1),
  ('a2222222-2222-2222-2222-222222222222','side_delt',0.5),
  ('a2222222-2222-2222-2222-222222222222','triceps',0.5),
  ('a3333333-3333-3333-3333-333333333333','chest',1),
  ('a3333333-3333-3333-3333-333333333333','triceps',0.5),
  ('a3333333-3333-3333-3333-333333333333','front_delt',0.5),
  ('a4444444-4444-4444-4444-444444444444','triceps',1),
  ('b1111111-1111-1111-1111-111111111111','back',1),
  ('b1111111-1111-1111-1111-111111111111','biceps',0.5),
  ('b1111111-1111-1111-1111-111111111111','rear_delt',0.5),
  ('b2222222-2222-2222-2222-222222222222','back',1),
  ('b2222222-2222-2222-2222-222222222222','biceps',0.5),
  ('b2222222-2222-2222-2222-222222222222','rear_delt',0.5),
  ('b3333333-3333-3333-3333-333333333333','rear_delt',1),
  ('b3333333-3333-3333-3333-333333333333','back',0.5),
  ('b4444444-4444-4444-4444-444444444444','biceps',1),
  ('c1111111-1111-1111-1111-111111111111','quads',1),
  ('c1111111-1111-1111-1111-111111111111','glutes',0.5),
  ('c2222222-2222-2222-2222-222222222222','quads',1),
  ('c2222222-2222-2222-2222-222222222222','glutes',1),
  ('c3333333-3333-3333-3333-333333333333','hamstrings',1),
  ('c3333333-3333-3333-3333-333333333333','glutes',1),
  ('c3333333-3333-3333-3333-333333333333','back',0.5),
  ('c4444444-4444-4444-4444-444444444444','glutes',1),
  ('c4444444-4444-4444-4444-444444444444','hamstrings',0.5)
on conflict (exercise_id, muscle) do update set weight = excluded.weight;

-- 4) RLS lengkap. Anon key ada di browser, jadi ini satu-satunya pagar data.
alter table user_profiles enable row level security;
drop policy if exists own_profile on user_profiles;
create policy own_profile on user_profiles using (id = auth.uid()) with check (id = auth.uid());

alter table workout_sessions enable row level security;
drop policy if exists own_sessions on workout_sessions;
create policy own_sessions on workout_sessions using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table body_metrics enable row level security;
drop policy if exists own_metrics on body_metrics;
create policy own_metrics on body_metrics using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table exercise_targets enable row level security;
drop policy if exists own_targets on exercise_targets;
create policy own_targets on exercise_targets
  using (exists (select 1 from workout_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from workout_sessions s where s.id = session_id and s.user_id = auth.uid()));

alter table set_records enable row level security;
drop policy if exists own_sets on set_records;
create policy own_sets on set_records
  using (exists (select 1 from exercise_targets t join workout_sessions s on s.id = t.session_id
                 where t.id = target_id and s.user_id = auth.uid()))
  with check (exists (select 1 from exercise_targets t join workout_sessions s on s.id = t.session_id
                 where t.id = target_id and s.user_id = auth.uid()));

alter table exercises enable row level security;
drop policy if exists read_exercises on exercises;
create policy read_exercises on exercises for select to authenticated using (true);
alter table exercise_muscles enable row level security;
drop policy if exists read_muscles on exercise_muscles;
create policy read_muscles on exercise_muscles for select to authenticated using (true);

-- 5) Foto progres: jadikan bucket PRIVAT (Dashboard > Storage > progress_photos > Edit > Public: off), lalu:
drop policy if exists own_photos on storage.objects;
create policy own_photos on storage.objects for all to authenticated
  using (bucket_id = 'progress_photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress_photos' and (storage.foldername(name))[1] = auth.uid()::text);
