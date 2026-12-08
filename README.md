# Go Shredded V2

Sistem kepelatihan hipertrofi: engine progres deterministik + AI hanya sebagai penjelas.

## Setup
1. **Rotate** semua key lama (Gemini & Supabase) — key lama pernah ada di zip/repo. Salin `.env.example` → `.env.local` dan isi key baru.
2. Supabase SQL editor, berurutan: `supabase/001_foundation.sql`, `002_migrate_and_secure.sql`, `003_features.sql`, `004_splits.sql`, `005_schedule.sql` (hari latihan; tanpa ini app tetap jalan dengan hari bawaan, tapi pilihan hari tidak tersimpan), `006_core.sql` (perut + kegel di akhir sesi), `007_no_band.sql` (pengganti dumbbell untuk gerakan band). 006 dan 007 **wajib** sebelum deploy, kalau tidak pembuatan sesi gagal.
3. Storage → bucket `progress_photos` → set **Private**.
4. (Opsional) isi `UPSTASH_REDIS_REST_URL/TOKEN` agar rate limit konsisten di serverless.
5. `npm install && npm test && npm run typecheck && npm run dev`

## Struktur
- `lib/engine/` — otak (murni TS, ada tes): progression, grader, explain, training utils
- `lib/workout/` — planner, rotation (recovery matrix), repository (satu-satunya akses DB)
- `app/api/*` — wajib login + rate limit; AI hanya menarasikan hasil engine
- `lib/workout/analytics.ts` — e1RM, prediksi, volume otot, PR, ringkasan mesocycle
- `lib/workout/substitutions.ts` — peta nyeri → penggantian gerakan (deterministik)
- Tab **Coach** — chat yang mengusulkan perubahan program; tidak ada yang berubah sebelum kamu menekan "Terapkan"

## Tes E2E (Playwright)
Alur yang diuji di browser mobile (Pixel 5 / Chromium): login → onboarding → Coach mengubah program → latihan (1-tap, RIR, timer, autosave) → rapor → dashboard, plus penolakan akses API tanpa login. Ada 25 tes di `e2e/`, berurutan karena saling bergantung.

**Yang nyata:** app Next.js dan Supabase. **Yang di-mock:** Gemini (di level browser), jadi tidak butuh kunci AI dan hasilnya deterministik.

Persiapan satu kali:
1. Buat project Supabase **khusus uji** (bukan produksi), jalankan SQL `001`–`004`.
2. `.env.local`: arahkan `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY` ke project uji itu.
3. `cp .env.e2e.example .env.e2e` dan isi `E2E_SUPABASE_URL` (sama dengan di atas) serta `E2E_SUPABASE_SERVICE_ROLE_KEY` (kunci service role **project uji**).
4. `npm install && npm run e2e:install`

Menjalankan: `npm run e2e` (atau `npm run e2e:ui` untuk mode interaktif). `npm run e2e:lint` memeriksa tanpa browser bahwa semua selector tes masih cocok dengan UI; jalankan setelah mengubah teks atau `data-testid`.

Pengaman: setup menolak jalan kecuali `E2E_CONFIRM_TEST_PROJECT=yes` dan URL Supabase app sama dengan URL tes. Tiap run membuat user baru (`e2e+<waktu>@example.test`) dan menghapus datanya di akhir.

## Deploy ke Vercel
1. **Jangan commit `.env.local`** (sudah ada di `.gitignore`). Isi variabel di Vercel: Project Settings → Environment Variables, **sebelum build** (`NEXT_PUBLIC_*` ditanam saat build):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, dan opsional `UPSTASH_REDIS_REST_URL/TOKEN`.
2. Sebelum `git push`, jalankan `npm run check:imports`. Ini menangkap penyebab paling umum "Module not found" di Vercel: file baru yang ada di komputer tetapi belum di-commit (`git commit -am` tidak ikut menyertakan file baru; pakai `git add -A`), atau nama file beda huruf besar/kecil (Vercel = Linux, case-sensitive).
3. `npm run typecheck` memakai `tsconfig.json` yang sama dengan build Vercel.
4. Jika `.env.local` pernah ter-push: hapus dari git (`git rm --cached .env.local`), **ganti semua key** (Supabase anon/service, Gemini), karena riwayat git masih menyimpannya.
