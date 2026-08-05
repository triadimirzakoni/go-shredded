'use client';

import { useRouter } from 'next/navigation';
import { Target, ArrowLeft, Trophy, Zap, Activity } from 'lucide-react';
import VolumeChart from '@/components/progress/VolumeChart';

export default function ProgressPage() {
  const router = useRouter();

  // Data Dummy untuk Dashboard (Nanti bisa disambung ke Supabase jika ada waktu)
  const currentBenchMax = Math.round(14 * (1 + 8/30)); // 1RM formula
  const currentRowMax = Math.round(16 * (1 + 8/30));

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_40%),_#020617] pb-32 text-white">
      
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <button onClick={() => router.push('/')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-zinc-800 bg-zinc-900 transition hover:bg-zinc-800">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-black text-white">Your Progress</h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Coach Dashboard</p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5">
        
        {/* Top Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5">
            <Target className="mb-3 text-emerald-500" size={22} />
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Current Streak</p>
            <p className="mt-1 text-3xl font-black text-white">3 Days</p>
          </div>
          <div className="rounded-[1.5rem] border border-emerald-500/20 bg-emerald-500/10 p-5">
            <Trophy className="mb-3 text-emerald-400" size={22} />
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/70">Floor Press 1RM</p>
            <div className="mt-1 flex items-baseline gap-1">
              <p className="text-3xl font-black text-emerald-400">{currentBenchMax}</p>
              <p className="text-sm font-bold text-emerald-500/50">kg</p>
            </div>
          </div>
        </div>

        {/* AI Prediction Card */}
        <div className="relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-900/50 p-6 shadow-xl">
          <div className="absolute -right-4 -top-4 text-emerald-500/5"><Activity size={100} /></div>
          <h3 className="relative flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-emerald-400">
            <Zap size={16} fill="currentColor" /> AI Prediction
          </h3>
          <div className="relative mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-zinc-400">Est. Dumbbell Row Max</p>
              <p className="mt-1 text-2xl font-black text-white">{currentRowMax}kg <span className="text-xs text-zinc-500">in 1 month</span></p>
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-400">Hypertrophy Goal</p>
              <p className="mt-1 text-sm font-bold text-white">Target volume 6000kg minggu depan untuk memicu muscle growth optimal.</p>
            </div>
          </div>
        </div>

        {/* Volume Chart */}
        <div className="pt-2">
          <VolumeChart />
        </div>

      </div>

      {/* Sticky Bottom Action */}
      <div className="fixed bottom-0 left-0 w-full border-t border-zinc-800 bg-zinc-950/90 p-4 pb-safe backdrop-blur-xl">
        <button onClick={() => router.push('/')} className="mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-all active:scale-[0.98]">
          Back To Today Workout
        </button>
      </div>

    </main>
  );
}