-- 003: profil granular, lingkar tubuh, cedera, RIR bersih, latihan pengganti. Jalankan SETELAH 001 dan 002.

-- 1) Profil: tujuan, otot prioritas, jadwal
alter table user_profiles
  add column if not exists goal text not null default 'build_muscle' check (goal in ('build_muscle','recomp','strength')),
  add column if not exists priority_muscle text check (priority_muscle in ('chest','back','shoulders','arms','legs')),
  add column if not exists days_per_week int not null default 3 check (days_per_week between 2 and 6),
  add column if not exists session_minutes int not null default 60 check (session_minutes between 20 and 180);

-- 2) Lingkar tubuh tambahan untuk tren transformasi
alter table body_metrics
  add column if not exists chest numeric,
  add column if not exists arm numeric;

-- 3) Cedera/nyeri aktif (sampai tanggal 'until'), dibuat dari persetujuan user di Coach
create table if not exists injury_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  area text not null check (area in ('shoulder','elbow','wrist','lower_back','knee')),
  severity text not null check (severity in ('mild','moderate','sharp')),
  until date not null,
  note text,
  created_at timestamptz default now()
);
create index if not exists injury_flags_user_until on injury_flags (user_id, until);
alter table injury_flags enable row level security;
drop policy if exists own_injuries on injury_flags;
create policy own_injuries on injury_flags using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 4) RIR dari versi lama selalu terisi default 2 (tidak nyata). Target lama tidak punya kolom decision,
--    target dari versi baru selalu punya, jadi itu pembeda yang tepat.
update set_records set rir = null
where target_id in (select id from exercise_targets where decision is null);

-- 5) Latihan pengganti (dihasilkan dari lib/workout/templates.ts)
insert into exercises (id, name, equipment_type, rep_min, rep_max, is_compound, form_cue) values
  ('d1111111-1111-1111-1111-111111111111','Dumbbell Lateral Raise','Dumbbell',10,15,false,'Angkat sampai sejajar bahu, siku sedikit menekuk, tanpa ayunan.'),
  ('d2222222-2222-2222-2222-222222222222','Dumbbell Hip Thrust','Dumbbell',8,12,true,'Punggung atas di bangku/sofa, dorong dari tumit, jepit glutes di atas.'),
  ('d3333333-3333-3333-3333-333333333333','Single-Leg Glute Bridge','Bodyweight',10,15,false,'Pinggul sejajar, jangan memutar badan, kontrol saat turun.'),
  ('d4444444-4444-4444-4444-444444444444','Band Pull-Apart','Resistance Band',12,20,false,'Lengan lurus, tarik sampai band menyentuh dada.')
on conflict (id) do update set rep_min = excluded.rep_min, rep_max = excluded.rep_max,
  is_compound = excluded.is_compound, form_cue = excluded.form_cue;

insert into exercise_muscles (exercise_id, muscle, weight) values
  ('d1111111-1111-1111-1111-111111111111','side_delt',1),
  ('d2222222-2222-2222-2222-222222222222','glutes',1),
  ('d2222222-2222-2222-2222-222222222222','hamstrings',0.5),
  ('d3333333-3333-3333-3333-333333333333','glutes',1),
  ('d3333333-3333-3333-3333-333333333333','hamstrings',0.5),
  ('d4444444-4444-4444-4444-444444444444','rear_delt',1),
  ('d4444444-4444-4444-4444-444444444444','back',0.5)
on conflict (exercise_id, muscle) do update set weight = excluded.weight;
