'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useFetchTodayWorkout } from '@/hooks/useFetchTodayWorkout';
import { useSyncRealization } from '@/hooks/useSyncRealization';
import SetRowInput from '@/components/workout/SetRowInput';
import RestTimer from '@/components/workout/RestTimer';
import { CheckCircle2 } from 'lucide-react';

export default function Home() {
  const { currentSession, startSession, finishWorkout } = useWorkoutStore();
  const { fetchWorkout, isLoading, error } = useFetchTodayWorkout();
  const { syncAndGenerateNext } = useSyncRealization();
  
  const [isSyncing, setIsSyncing] = useState(false);
  const router = useRouter();

  // Load data dari Supabase saat aplikasi dibuka
  useEffect(() => {
    async function loadData() {
      if (!currentSession) {
        const session = await fetchWorkout();
        if (session) startSession(session);
      }
    }
    loadData();
  }, [currentSession, fetchWorkout, startSession]);

  const handleFinish = async () => {
    if (!currentSession) return;
    setIsSyncing(true);
    try {
      // Sinkronisasi data aktual ke database
      await syncAndGenerateNext(currentSession);
      // Ubah status di state lokal menjadi selesai
      finishWorkout();
      // Pindah ke halaman Report
      router.push('/review');
    } catch (error) {
      console.error("Gagal menyelesaikan workout:", error);
      alert("Terjadi kesalahan jaringan.");
      setIsSyncing(false);
    }
  };

  // ------------------------------------------------------------------
  // UI: STATE LOADING / ERROR
  // ------------------------------------------------------------------
  if (isLoading || (!currentSession && !error)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-zinc-800 border-t-emerald-500"></div>
        <p className="animate-pulse text-xs font-bold uppercase tracking-widest text-zinc-500">Building Session...</p>
      </div>
    );
  }

  if (error || !currentSession) {
    return <div className="p-10 text-center text-red-500 font-bold">{error || 'Data kosong'}</div>;
  }

  // ------------------------------------------------------------------
  // UI: JIKA HARI INI SUDAH SELESAI WORKOUT
  // ------------------------------------------------------------------
  if (currentSession.isFinished) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_50%),_#020617] px-6 text-center text-white">
        <div className="rounded-full bg-emerald-500/10 p-6 shadow-[0_0_60px_rgba(16,185,129,0.2)]">
          <CheckCircle2 size={80} className="text-emerald-500" strokeWidth={1.5} />
        </div>
        <h1 className="mt-8 text-3xl font-black tracking-tight sm:text-4xl">Session Complete!</h1>
        <p className="mt-4 max-w-sm text-sm font-medium leading-relaxed text-zinc-400">
          Great job today! Ototmu butuh waktu untuk recovery. Istirahatlah, makan protein yang cukup, dan sampai jumpa besok.
        </p>
        
        <div className="mt-12 flex w-full max-w-xs flex-col gap-3">
          <button 
            onClick={() => router.push('/review')} 
            className="rounded-2xl bg-white py-4 font-black uppercase tracking-widest text-black shadow-lg transition-all active:scale-95"
          >
            See Coach Report
          </button>
          <button 
            onClick={() => router.push('/progress')} 
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 py-4 font-black uppercase tracking-widest text-white transition-all active:scale-95 hover:bg-zinc-800"
          >
            View Dashboard
          </button>
        </div>
      </main>
    );
  }

  // ------------------------------------------------------------------
  // UI: STATE WORKOUT (Belum Selesai)
  // ------------------------------------------------------------------
  const totalSets = currentSession.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
  const completedSets = currentSession.exercises.reduce((sum, ex) => sum + ex.realizedSets.filter(s => s.isCompleted).length, 0);
  const progressPercent = Math.round((completedSets / Math.max(1, totalSets)) * 100);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_40%),_#020617] pb-32 text-white">
      
      {/* HEADER: Progress Bar & Title */}
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-xl">
        {/* Progress Bar Line */}
        <div className="h-1.5 w-full bg-zinc-900">
          <div className="h-full bg-emerald-500 transition-all duration-500 ease-out" style={{ width: `${progressPercent}%` }}></div>
        </div>
        
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div>
            <h1 className="text-xl font-black tracking-tight sm:text-2xl">{currentSession.routineName}</h1>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
              {completedSets} / {totalSets} Sets Completed
            </p>
          </div>
          <div className="flex h-10 items-center rounded-2xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-black text-emerald-400">
            {progressPercent}%
          </div>
        </div>
      </div>

      {/* KONTEN LATIHAN */}
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-5">
        {currentSession.exercises.map((ex) => (
          <section key={ex.exerciseId} className="rounded-3xl border border-zinc-800/80 bg-zinc-950/50 px-4 py-5 shadow-xl sm:px-5 sm:py-6">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-black leading-tight text-white">{ex.exerciseName}</h2>
                <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                  Target: <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-300">{ex.targetWeight}kg × {ex.targetReps}</span>
                </p>
              </div>
              {ex.intensityTag && (
                <span className="inline-flex w-max items-center rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-red-400">
                  ⚡ {ex.intensityTag}
                </span>
              )}
            </div>

            <div className="space-y-1">
              {ex.realizedSets.map((set) => (
                <SetRowInput key={set.id} exerciseId={ex.exerciseId} setRecord={set} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* FLOATING TIMER & STICKY FINISH BAR */}
      <RestTimer />

      <div className="fixed bottom-0 z-40 w-full border-t border-zinc-800 bg-zinc-950/95 p-4 pb-safe backdrop-blur-xl">
        <div className="mx-auto max-w-5xl">
          <button 
            onClick={handleFinish}
            disabled={isSyncing || completedSets === 0}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black shadow-[0_0_40px_rgba(255,255,255,0.15)] transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {isSyncing ? 'SYNCING DATA...' : 'FINISH WORKOUT 🏁'}
          </button>
        </div>
      </div>
    </main>
  );
}