# Go Shredded — Audit, Perbaikan, dan Status

## Temuan di kode lama
**Logika:** double progression palsu (range tidak disimpan) · loncat beban +2kg hardcode · RIR selalu default 2 · deload instan 10% tanpa plateau/fatigue · ghost logging mengisi dari target · rest timer 90 dtk & ikut nyala saat uncheck.
**Data:** generate sesi duplikat di 2 hook, sesi berikutnya dipra-buat +3 hari (sesi ganda) · "hari ini" pakai UTC (salah di WIB) · tipe sesi ditebak dari nama · insert tanpa cleanup, update set N+1 · skema DB tidak ada di repo · onboarding menyimpan profil ke `DUMMY_USER_ID`, bukan user login (profil asli tak pernah terbaca) · kartu Readiness 88% / Sleep 7j42m & streak "Active" adalah angka palsu.
**AI:** skor dikarang Gemini (melanggar prinsip V2.0) · `zod` tidak ada di package.json (build gagal) · route API tanpa auth/rate limit (kuota Gemini bisa dihabiskan siapa saja).
**Keamanan:** `.env.local` ikut di zip & tidak di-.gitignore · foto progres di bucket publik (`getPublicUrl`) · RLS tidak terlihat di repo.

## Sudah diperbaiki di versi ini
| Area | Perubahan |
|---|---|
| Engine | Double progression nyata (rep range), equipment-aware (tangga tempo/pause/drop-set bila lompatan >15%), plateau 3 sesi, fatigue, micro-deload 15% snap ke beban yang ada, RIR `null` ≠ 0 |
| Jadwal | Muscle Recovery Matrix + Adaptive Skip, mesocycle 5 minggu (base/overload/peak/deload) yang mengubah volume |
| Arena | Ghost logging (1-tap isi dari sesi lalu), RIR 1-tap (0/1/2/3+), smart rest timer berbasis RIR, timer tidak nyala saat uncheck, autosave 1,5 dtk |
| Lobby | Readiness form nyata (tidur/nyeri/stres → potong set), kartu recovery nyata |
| Penjelas | "Kenapa latihan berubah?" deterministik (jalan tanpa AI), keputusan engine disimpan di DB (`decision` jsonb) |
| Rapor | Skor dihitung engine (adherence/performa/stimulus/fatigue/progres); Gemini hanya narasi; ada narasi offline bila AI gagal |
| Onboarding | Inventory alat nyata (dumbbell per kg, band, pull-up bar), pakai user login |
| Data | Satu repository, tanggal lokal, unique 1 sesi/hari, cleanup bila insert gagal, 1 request simpan set |
| Keamanan | API wajib login + rate limit + validasi zod, `.gitignore` benar, foto privat + signed URL, RLS lengkap |

## Putaran 2: yang tadinya "belum dikerjakan", kini selesai
| Fitur | Implementasi |
|---|---|
| PR detection | Weight/Rep/Volume PR real-time di baris set (badge 🏆), dibanding rekor historis + set lain di sesi yang sama; sesi pertama suatu latihan tidak dihitung PR |
| Ghost & rekor setelah refresh | Sebelumnya hilang saat halaman dimuat ulang; kini dipasang ulang dari riwayat (`attachContext`) |
| e1RM + prediksi goal | Grafik per latihan, regresi linear, garis proyeksi 4 minggu, target e1RM (tersimpan di perangkat), "target tercapai ± N minggu"; menolak memprediksi bila data < 4 sesi / < 2 minggu atau tren tidak naik |
| Radar volume per otot | Set 7 hari (langsung 1, tidak langsung 0,5) vs target minimum, plus status per otot |
| Tren tubuh & slider foto | Berat vs pinggang/dada/lengan (sumbu ganda); slider before/after dengan pilihan tanggal, foto via signed URL |
| Ulasan mesocycle | Ringkasan deterministik (kepatuhan, perubahan e1RM, otot kurang volume); Gemini opsional, ada narasi offline |
| Chat Coach Titan | **Halamannya sebelumnya tidak pernah ada** (hook saja). Kini ada tab Coach: AI hanya mengenali area nyeri, program diubah oleh tabel deterministik `substitutions.ts`, dan baru diterapkan setelah user menekan "Terapkan" (sesi hari ini dibuat ulang bila belum dimulai). Gejala darurat → diarahkan ke medis |
| Onboarding granular | Tujuan (bangun otot/recomp/kekuatan → rentang reps), otot prioritas (+1 set), hari/minggu, durasi maksimal sesi (set dipangkas agar muat) |
| Lingkar dada & lengan | Input di rapor + tren di dashboard |
| Rate limit | Adapter Upstash Redis (REST, tanpa dependensi) bila dikonfigurasi; fallback memori; teruji dengan fetch palsu |
| RIR lama | Migrasi 003 mengosongkan RIR dari target buatan versi lama (pembedanya: kolom `decision` kosong) |
| Kualitas kode | `@ts-nocheck` di review dilepas; bug tipe React 19 (`useRef()` tanpa argumen) diperbaiki; bug store hasil patch saya sendiri tertangkap oleh typecheck dan diperbaiki |

## Putaran 4
| Fitur | Implementasi |
|---|---|
| Full Body A/B | Split 2 hari kini bergantian A (Floor Press, Row, Goblet, RDL, OHP) dan B (Push-up, Pull-up, Bulgarian, RDL ringan, Curl); dada, punggung, quads, hamstrings, glutes kena langsung di kedua hari. Varian ditentukan dari nama sesi Full terakhir (aman untuk data lama) |
| Ulasan mingguan | 7 hari vs 7 hari sebelumnya: sesi vs target, set, tonase, RIR, latihan yang e1RM-nya naik, otot di bawah minimum. Deterministik; persen = `null` (bukan NaN) bila tak ada pembanding |
| Band bertingkat | Inventori band (light/medium/heavy) dibaca dari onboarding dan diperlakukan sebagai level 1–3 di engine: tangga teknik dulu, baru naik band; hanya naik ke band yang dimiliki; deload turun ke level yang ada. Band **dikecualikan dari e1RM dan tonase** (level bukan kg), UI menampilkan "Band medium", bukan "2kg" |

## Putaran 5: tes E2E
- 25 tes Playwright di `e2e/` (6 file + setup): onboarding & pratinjau split, Coach (usulan → konfirmasi → sesi benar-benar berganti; "Tidak" tidak mengubah apa pun), arena (isi 1-tap, RIR tanpa default, timer hanya saat set selesai, autosave + muat ulang), rapor (skor engine, narasi AI mock, rapor tersimpan tidak memanggil AI lagi, fallback offline saat AI gagal), dashboard, dan 401 untuk API tanpa login.
- `data-testid` ditambahkan ke elemen kunci; timer istirahat yang menutupi area klik ditangani lewat helper.
- Pengaman: menolak jalan tanpa `E2E_CONFIRM_TEST_PROJECT=yes`, memeriksa app & tes menunjuk Supabase yang sama, user uji dihapus di teardown.

## Putaran 6: pra-periksa build Vercel (dari log build yang gagal)
Build gagal dengan `Module not found: ReadinessForm / RecoveryCard`. Di paket ini kedua file ada dan seluruh 171 import ter-resolve (case-sensitive), jadi file itu tidak sampai ke GitHub (penyebab paling umum: `git commit -am` tidak menyertakan file baru). Skrip `npm run check:imports` kini mendeteksi kasus ini (diuji pada repo simulasi yang meniru kesalahan itu).

Masalah lain yang kutemukan lewat pemeriksaan ini, dan akan muncul sesudah error di atas teratasi:
| Temuan | Perbaikan |
|---|---|
| `tsconfig.json` tanpa `target` = ES5 → **9 error TS2802** (iterasi `Set`/`Map`) di build | `target: ES2017` (9 error → 0, terbukti dengan uji ES5 vs ES2017) |
| `typescript` di-pin **5.6.3**, `tsconfig.test.json` memakai `ignoreDeprecations: "6.0"` yang ditolak TS 5.6 | Opsi dihapus; `npm test` kompatibel TS 5.6 |
| `.env.local` ikut ter-clone di Vercel (log: `Environments: .env.local`) → **key ada di repo GitHub** | Wajib rotate semua key & `git rm --cached .env.local`; isi env di dashboard Vercel |
| `lib/supabase.ts` melempar error samar bila env kosong | Pesan jelas + petunjuk Vercel |
| Panggilan AI tersebar di 3 route, `ai` kamu v7 (API tak bisa kuverifikasi) | Dipusatkan di `lib/server/ai.ts`; kode aslimu juga sudah memakai `generateObject`/`streamText` |
| `z.enum(['none', ...PAIN_AREAS])` bergantung inferensi tuple | Tuple `as const` + cek sinkron ke `PainArea` saat kompilasi |
| **Build #2 (log asli):** `lib/photos.ts` gagal type-check: di tipe Supabase asli `signedUrl` bisa `null`; anotasiku mengira `string` (dipasang untuk meredam stub, bukan dari tipe asli) | Anotasi diperbaiki (`string \| null`) |
| Hasil query bertingkat (`SESSION_SELECT`) bergantung pada parser tipe `select` supabase-js yang tak bisa kuverifikasi | Hasil dipaksa ke tipe eksplisit di 5 titik (repository + review); data tetap dipetakan oleh `formatSupabaseSession` |
| Adapter AI masih bergantung pada tipe SDK `ai` v7 | Pemanggilan SDK dibungkus kontrak sendiri di `lib/server/ai.ts` |
| Folder `test/` dan `scripts/` ikut type-check build Vercel | Dikecualikan dari `tsconfig.json` (tes punya tsconfig sendiri, tetap dijalankan `npm test`) |

## Verifikasi (jujur soal batasnya)
- `npm test`: 7 suite lolos (di sandbox memakai TS 6; opsi yang tidak kompatibel dengan TS 5.6 sudah dibuang).
- **Pelajaran dari build #2:** stub-ku menyembunyikan ketidakcocokan dengan tipe pustaka asli. Build Vercel sudah lolos tahap kompilasi (`✓ Compiled successfully`), jadi sisa risiko hanya pada type-check dengan tipe pustaka asli; Next menampilkan satu error per putaran, jadi bila masih ada yang lain, kirim lognya.
- **`next build` tetap belum pernah kujalankan** (sandbox tanpa `next`/jaringan). Pra-periksa yang menyerupainya: typecheck seluruh proyek dengan `target`/`isolatedModules` seperti tsconfig-mu, resolusi import case-sensitive + keterlacakan git. Tipe pustaka eksternal (recharts, AI SDK v7, Supabase) tetap hanya terverifikasi lewat stub, jadi build pertama masih bisa menemukan error lain; kirim lognya dan kubereskan.
- **E2E belum pernah dijalankan** (tidak ada browser). Terverifikasi: Playwright memuat konfigurasi & menemukan 25 tes, tipe spesifikasi valid, 81 selector cocok dengan UI.

## Yang masih belum ada / keterbatasan
- Dimensi "Execution" di rapor tidak terukur tanpa video/sensor.
- Band: sesi pertama selalu mulai dari level terendah yang dimiliki; tanpa inventori band = perilaku lama (BW).
- Ulasan mingguan memakai jendela bergulir 7 hari, bukan minggu kalender.
- Sinyal volume butuh data minimal; minggu pertama pengguna baru tidak mendapat penyesuaian.
- E2E hanya mencakup Chromium mobile; tidak mencakup upload foto, Safari/Firefox, maupun Gemini sungguhan.
