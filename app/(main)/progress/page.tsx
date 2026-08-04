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
    <main className="min-h-screen bg-black text-white pb-24">
      
      {/* Header */}
      <div className="sticky top-0 bg-black/80 backdrop-blur-md z-10 p-4 border-b border-zinc-800 flex items-center gap-3">
        <button onClick={() => router.push('/')} className="p-2 bg-zinc-900 rounded-full active:scale-90">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-black text-white uppercase">Your Progress</h1>
      </div>

      <div className="p-4 space-y-6">
        
        {/* STATS HIGHLIGHT */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
            <Target className="text-zinc-500 mb-2" size={20} />
            <p className="text-xs text-zinc-500 font-bold uppercase">Current Streak</p>
            <p className="text-2xl font-black text-white mt-1">12 Days</p>
          </div>
          <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
            <Maximize className="text-green-500 mb-2" size={20} />
            <p className="text-xs text-zinc-500 font-bold uppercase">DB Press Max</p>
            <p className="text-2xl font-black text-green-500 mt-1">20kg <span className="text-sm">x15</span></p>
          </div>
        </div>

        {/* VOLUME CHART */}
        <VolumeChart />

        {/* TRANSFORMATION PREVIEW (Placeholder) */}
        <div>
          <h3 className="text-xs font-black text-zinc-500 uppercase mb-3 tracking-wider flex items-center gap-2">
            <History size={16} /> Transformation
          </h3>
          <div className="flex gap-2">
            <div className="flex-1 aspect-[3/4] bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center relative overflow-hidden group">
              <span className="text-zinc-600 font-bold z-10">Day 1</span>
              {/* Nanti diisi image URL dari Supabase */}
            </div>
            <div className="flex-1 aspect-[3/4] bg-zinc-900 border border-green-500/30 rounded-xl flex items-center justify-center relative overflow-hidden">
              <span className="text-green-500 font-bold z-10">Day 30</span>
              {/* Nanti diisi image URL dari Supabase */}
            </div>
          </div>
        </div>

        <button 
          onClick={() => router.push('/')}
          className="w-full mt-4 flex items-center justify-center gap-2 p-4 bg-zinc-800 text-white font-black rounded-2xl active:scale-95 transition-all"
        >
          BACK TO TODAY WORKOUT
        </button>

      </div>
    </main>
  );
}