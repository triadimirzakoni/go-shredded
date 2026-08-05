'use client';

import { useEffect, useState } from 'react';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useRouter } from 'next/navigation';
import { CheckCircle2, TrendingUp, Timer, Utensils, AlertCircle, ArrowRight } from 'lucide-react';

interface ReportData {
  score: number;
  recoveryHours: number;
  volumeShift: number;
  highlights: string[];
  coachVerdict: string;
  nutrition: string;
}

export default function ReviewPage() {
  const { currentSession } = useWorkoutStore();
  const router = useRouter();
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchReport() {
      if (!currentSession) return;
      
      try {
        const payload = {
          workoutData: currentSession.exercises.map(ex => ({
            name: ex.exerciseName,
            target: `${ex.targetSets} sets x ${ex.targetReps} reps @ ${ex.targetWeight}kg`,
            actual: ex.realizedSets.filter(s => s.isCompleted).map(s => `${s.actualReps} reps @ ${s.actualWeight}kg`)
          }))
        };

        const res = await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
  const data = await res.json();
  console.log("🔥 HASIL DARI AI GEMINI:", data); // <--- TAMBAH INI
  setReport(data);
} else {
  console.error("🚨 API ERROR:", await res.text());
}
      } catch (error) {
        console.error("Gagal load report", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchReport();
  }, [currentSession]);

  if (!currentSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-5 text-white">
        <p className="text-zinc-500">Tidak ada data sesi aktif.</p>
        <button onClick={() => router.push('/')} className="mt-4 font-bold text-emerald-500 hover:text-emerald-400">Kembali ke Home</button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_40%),_#020617] text-white">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-24 w-24 animate-ping rounded-full bg-emerald-500/20"></div>
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-zinc-800 border-t-emerald-500"></div>
        </div>
        <h2 className="mt-8 text-xl font-black uppercase tracking-widest text-white">AI Coach Analyzing</h2>
        <p className="mt-2 text-sm font-semibold text-zinc-500">Evaluating your performance data...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_50%),_#020617] pb-32 text-white">
      <div className="mx-auto max-w-2xl px-5 pt-12">
        
        {/* Title */}
        <div className="text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Session Complete</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Coach Report</h1>
        </div>

        {/* Score Card */}
        <div className="mt-8 flex flex-col items-center justify-center rounded-[2rem] border border-zinc-800/80 bg-zinc-900/50 p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-md">
          <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-[6px] border-zinc-800 bg-black shadow-[0_0_40px_rgba(16,185,129,0.15)]">
            {/* SVG Progress Circle (Simplified for 0-100 logic) */}
            <svg className="absolute inset-0 h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" fill="transparent" stroke="currentColor" strokeWidth="8" className="text-emerald-500/20" />
              <circle cx="50" cy="50" r="46" fill="transparent" stroke="currentColor" strokeWidth="8" className="text-emerald-500 transition-all duration-1000 ease-out" strokeDasharray={`${(report?.score || 0) * 2.89} 289`} />
            </svg>
            <div className="text-center">
              <span className="text-4xl font-black text-white">{report?.score || 0}</span>
            </div>
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Overall Performance</p>
        </div>

        {/* Highlight Stats */}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5 shadow-lg">
            <TrendingUp className="mb-3 text-emerald-500" size={24} />
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Volume Shift</p>
            <p className="mt-1 text-2xl font-black text-white">
              {report?.volumeShift && report.volumeShift > 0 ? '+' : ''}{report?.volumeShift || 0}%
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5 shadow-lg">
            <Timer className="mb-3 text-blue-500" size={24} />
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Est. Recovery</p>
            <p className="mt-1 text-2xl font-black text-white">{report?.recoveryHours || 48}h</p>
          </div>
        </div>

        {/* Highlights List */}
        <div className="mt-8">
          <h3 className="mb-4 text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Key Takeaways</h3>
          <div className="space-y-3">
            {report?.highlights?.map((hl, idx) => (
              <div key={idx} className="flex items-start gap-3 rounded-2xl border border-zinc-800/60 bg-zinc-950/50 p-4">
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />
                <p className="text-sm font-semibold leading-relaxed text-zinc-200">{hl}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Coach Verdict */}
        <div className="relative mt-8 overflow-hidden rounded-[2rem] border border-emerald-500/20 bg-emerald-500/5 p-6 sm:p-8">
          <div className="absolute -right-4 -top-4 text-emerald-500/10"><AlertCircle size={120} /></div>
          <h3 className="relative flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-emerald-400">
            <AlertCircle size={16} /> Coach's Verdict
          </h3>
          <p className="relative mt-4 text-sm leading-relaxed text-zinc-300">
            {report?.coachVerdict || "Sesi yang solid. Istirahat cukup dan kita lanjut progression minggu depan."}
          </p>
        </div>

        {/* Nutrition */}
        <div className="mt-4 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5">
          <h3 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">
            <Utensils size={14} /> Nutrition Advice
          </h3>
          <p className="mt-2 text-sm font-medium text-zinc-300">{report?.nutrition || "Konsumsi protein yang cukup."}</p>
        </div>
      </div>

      {/* Sticky Bottom Action */}
      <div className="fixed bottom-0 left-0 w-full border-t border-zinc-800 bg-zinc-950/90 p-4 pb-safe backdrop-blur-xl">
        <button onClick={() => router.push('/progress')} className="mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-all active:scale-[0.98]">
          View Progress Dashboard <ArrowRight size={18} />
        </button>
      </div>
    </main>
  );
}