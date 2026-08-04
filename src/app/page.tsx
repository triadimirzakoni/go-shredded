// src/app/page.tsx
'use client';

import { Activity, ArrowRight, CalendarDays, Camera, Dumbbell, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(248,113,113,0.16),_transparent_35%),linear-gradient(135deg,_#030712_0%,_#111827_100%)] px-4 py-6 text-neutral-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <section className="overflow-hidden rounded-[28px] border border-white/10 bg-neutral-900/80 p-6 shadow-2xl shadow-black/30 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-sm font-medium text-red-300">
                <Sparkles className="h-4 w-4" />
                Focus mode
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                GO <span className="text-red-500">SHREDDED</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-neutral-400 sm:text-base">
                Bukan sekadar catatan latihan — ini ruang buat konsistensi, progres, dan hasil yang terasa.
              </p>
            </div>
            <div className="hidden rounded-2xl border border-white/10 bg-white/5 p-3 sm:block">
              <Dumbbell className="h-6 w-6 text-red-400" />
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-neutral-800 to-neutral-900 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-400">Volume minggu ini</p>
                  <p className="mt-1 text-3xl font-semibold text-white">12.450 <span className="text-base font-medium text-neutral-500">kg</span></p>
                </div>
                <div className="rounded-2xl bg-red-500/10 p-3">
                  <Activity className="h-6 w-6 text-red-400" />
                </div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-neutral-800">
                <div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-red-500 to-orange-400" />
              </div>
              <p className="mt-2 text-sm text-neutral-500">Target minggu ini: 15.000 kg</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-sm text-neutral-400">Streak aktif</p>
              <p className="mt-2 text-4xl font-semibold text-white">7</p>
              <p className="mt-2 text-sm text-neutral-500">hari berturut-turut</p>
            </div>
          </div>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-neutral-900/80 p-4 shadow-xl shadow-black/20 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Mulai latihan</h2>
            <div className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300">Ready</div>
          </div>

          <div className="grid gap-3">
            <button
              onClick={() => router.push('/workout/active')}
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-red-500 to-orange-500 px-4 py-4 text-left font-semibold text-white shadow-lg shadow-red-500/20 transition-transform duration-200 active:scale-[0.98]"
            >
              <span className="flex items-center gap-3">
                <Dumbbell className="h-5 w-5" />
                Mulai sesi kosong
              </span>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              onClick={() => alert('Fitur template akan segera hadir!')}
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left font-medium text-neutral-200 transition-colors duration-200 hover:bg-white/10"
            >
              Pilih jadwal template
            </button>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <button className="rounded-[20px] border border-white/10 bg-neutral-900/70 p-4 text-left transition-colors duration-200 hover:bg-neutral-800/80">
            <div className="mb-3 inline-flex rounded-2xl bg-white/5 p-2.5">
              <CalendarDays className="h-5 w-5 text-neutral-300" />
            </div>
            <p className="font-semibold text-white">Log history</p>
            <p className="mt-1 text-sm text-neutral-500">Lihat progres latihan sebelumnya</p>
          </button>

          <button className="rounded-[20px] border border-white/10 bg-neutral-900/70 p-4 text-left transition-colors duration-200 hover:bg-neutral-800/80">
            <div className="mb-3 inline-flex rounded-2xl bg-white/5 p-2.5">
              <Camera className="h-5 w-5 text-neutral-300" />
            </div>
            <p className="font-semibold text-white">Body photo</p>
            <p className="mt-1 text-sm text-neutral-500">Pantau perubahan fisik dengan lebih rapi</p>
          </button>
        </section>
      </div>
    </main>
  );
}