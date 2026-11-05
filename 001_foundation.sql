-- Go Shredded V2: fondasi data (Fase 1). Jalankan di Supabase SQL editor.
-- Prinsip: RIR boleh NULL (tidak ada default palsu), tanggal lokal disimpan terpisah,
-- tipe sesi adalah kolom (bukan tebak dari nama), semua tabel user dilindungi RLS.

create table if not exists equipment_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('dumbbell','barbell_plate','band','pullup_bar')),
  weight_kg numeric,            -- dumbbell: 5, 7.5, 10 ... ; band: null
  label text,                   -- band: 'light' / 'heavy'
  unique (user_id, kind, weight_kg, label)
);

alter table exercises
  add column if not exists rep_min int not null default 8,
  add column if not exists rep_max int not null default 12,
  add column if not exists is_compound boolean not null default false,
  add column if not exists form_cue text;

create table if not exists exercise_muscles (        -- direct 1.0 / indirect 0.5
  exercise_id uuid references exercises(id) on delete cascade,
  muscle text not null,
  weight numeric not null check (weight > 0 and weight <= 1),
  primary key (exercise_id, muscle)
);

create table if not exists mesocycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  length_weeks int not null default 5,
  goal text not null default 'build_muscle'
);

alter table workout_sessions
  add column if not exists session_type text check (session_type in ('push','pull','legs','full')),
  add column if not exists mesocycle_id uuid references mesocycles(id),
  add column if not exists week_no int,
  add column if not exists local_date date,             -- tanggal zona waktu USER (bukan UTC)
  add column if not exists status text not null default 'planned'
    check (status in ('planned','in_progress','finished','skipped'));

alter table exercise_targets
  add column if not exists rep_min int,
  add column if not exists rep_max int,
  add column if not exists technique text,
  add column if not exists decision jsonb;              -- output engine (untuk AI Explainer)

alter table set_records alter column rir drop default;  -- NULL = belum diisi
alter table set_records drop constraint if exists rir_range;
alter table set_records add constraint rir_range check (rir is null or rir between 0 and 5);

create table if not exists readiness_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references workout_sessions(id) on delete cascade,
  sleep_hours numeric, soreness int check (soreness between 1 and 10), stress int check (stress between 1 and 10),
  created_at timestamptz default now()
);

-- RLS (wajib: anon key ada di browser)
do $$ declare t text; begin
  foreach t in array array['equipment_inventory','mesocycles','readiness_checks'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists own_rows on %I', t);
    execute format('create policy own_rows on %I using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
-- Pastikan juga RLS aktif di: user_profiles, workout_sessions, body_metrics (dan
-- exercise_targets / set_records lewat join ke sesi milik user).
