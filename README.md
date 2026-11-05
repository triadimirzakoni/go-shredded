# Go Shredded V2

Sistem kepelatihan hipertrofi: engine progres deterministik + AI hanya sebagai penjelas.

## Setup
1. **Rotate** semua key lama (Gemini & Supabase) — key lama pernah ada di zip/repo. Salin `.env.example` → `.env.local` dan isi key baru.
2. Supabase SQL editor, berurutan: `supabase/001_foundation.sql`, `002_migrate_and_secure.sql`, `003_features.sql`, `004_splits.sql`.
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
