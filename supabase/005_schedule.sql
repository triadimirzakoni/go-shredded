-- 005: hari latihan pilihan user (bukan cuma jumlah per minggu) dan gaya split. Jalankan SETELAH 001–004.
-- Angka hari = Date.getDay() di JavaScript: 0 = Minggu, 1 = Senin, ... 6 = Sabtu.
-- Kosong (null) = app memakai hari bawaan dari days_per_week (mis. 3 -> Sen, Rab, Jum).

alter table user_profiles
  add column if not exists training_days int[]
    check (
      training_days is null
      or (cardinality(training_days) between 2 and 6 and training_days <@ array[0,1,2,3,4,5,6])
    );

-- Gaya split: standard = ada hari kaki; upper_focus = tanpa leg day, 1 gerakan kaki ± seminggu sekali.
alter table user_profiles
  add column if not exists split_style text not null default 'standard'
    check (split_style in ('standard','upper_focus'));

-- Supaya "hari ini" (sudah dibuat / dilewati) cepat dicari, termasuk sesi berstatus skipped.
create index if not exists workout_sessions_user_local_date on workout_sessions (user_id, local_date);
