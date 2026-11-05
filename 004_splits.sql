-- 004: izinkan tipe sesi Upper/Lower/Full (split sesuai hari per minggu). Jalankan setelah 001-003. Aman dijalankan ulang.
do $$ declare c text; begin
  for c in select conname from pg_constraint
           where conrelid = 'workout_sessions'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%session_type%'
  loop execute format('alter table workout_sessions drop constraint %I', c); end loop;
end $$;
alter table workout_sessions add constraint session_type_valid
  check (session_type in ('push','pull','legs','upper','lower','full'));
