// ==========================================
// src/app/(main)/progress/page.tsx
// ==========================================
'use client';

import VolumeChart from '@/components/progress/VolumeChart';
import { useRouter } from 'next/navigation';
import { History, Target, ArrowLeft, Maximize } from 'lucide-react';

export default function ProgressPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] text-white pb-24">
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button onClick={() => router.push('/')} className="grid h-11 w-11 place-items-center rounded-full border border-zinc-800 bg-zinc-900/80 text-zinc-200 transition hover:bg-zinc-800">
            <ArrowLeft size={20} />
          </button>
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-emerald-400/70">Progress</p>
            <h1 className="text-xl font-black text-white">Your Progress</h1>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
            <Target className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Current Streak</p>
            <p className="mt-2 text-3xl font-black text-white">12 Days</p>
          </div>
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
            <Maximize className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">DB Press Max</p>
            <p className="mt-2 text-3xl font-black text-emerald-400">20kg <span className="text-lg">x15</span></p>
          </div>
        </div>

        <VolumeChart />

        <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
          <h3 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-zinc-500">
            <History size={16} /> Transformation
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex aspect-[3/4] items-center justify-center rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 text-zinc-500">
              Day 1
            </div>
            <div className="flex aspect-[3/4] items-center justify-center rounded-[1.25rem] border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              Day 30
            </div>
          </div>
        </div>

        <button onClick={() => router.push('/')} className="flex items-center justify-center gap-2 rounded-[1.25rem] bg-white px-4 py-4 text-lg font-black text-black transition hover:opacity-90">
          BACK TO TODAY WORKOUT
        </button>
      </div>
    </main>
  );
}