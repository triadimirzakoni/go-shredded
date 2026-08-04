// ==========================================
// src/app/(main)/page.tsx
// ==========================================
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useFetchTodayWorkout } from '@/hooks/useFetchTodayWorkout';
import { useSyncRealization } from '@/hooks/useSyncRealization';
import SetRowInput from '@/components/workout/SetRowInput';

export default function Home() {
  // Global State (Zustand)
  const { currentSession, startSession, finishWorkout } = useWorkoutStore();
  
  // Custom Hooks (Supabase Database)
  const { fetchWorkout, isLoading, error } = useFetchTodayWorkout();
  const { syncAndGenerateNext } = useSyncRealization();
  
  // Local State & Router
  const [isSyncing, setIsSyncing] = useState(false);
  const router = useRouter();

  // 1. Ambil data dari Database saat aplikasi pertama dibuka
  useEffect(() => {
    async function loadData() {
      if (!currentSession || currentSession.isFinished) {
        const session = await fetchWorkout();
        if (session) {
          startSession(session);
        }
      }
    }
    loadData();
  }, [currentSession, fetchWorkout, startSession]);

  // 2. Fungsi saat tombol "FINISH WORKOUT" ditekan
  const handleFinish = async () => {
    if (!currentSession) return;
    
    setIsSyncing(true); // Ubah tombol jadi status loading (mencegah klik 2x)
    
    try {
      // A. Simpan realisasi aktual & Hitung Overload sesi depan (Auto-Regulation)
      await syncAndGenerateNext(currentSession);
      
      // B. Tandai state di frontend sebagai selesai
      finishWorkout();
      
      // C. Arahkan user ke halaman AI Coach Review
      router.push('/review');
    } catch (error) {
      console.error("Gagal menyelesaikan workout:", error);
      alert("Terjadi kesalahan jaringan. Coba lagi.");
      setIsSyncing(false);
    }
  };

  // =======================================================================
  // UI: STATE LOADING / ERROR
  // =======================================================================
  if (isLoading || (!currentSession && !error)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
        <div className="w-12 h-12 border-4 border-zinc-800 border-t-green-500 rounded-full animate-spin mb-4"></div>
        <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs animate-pulse">
          Building Your Targets...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white p-6 text-center">
        <p className="text-red-400 font-bold mb-3">{error}</p>
        <button
          onClick={async () => {
            const session = await fetchWorkout();
            if (session) startSession(session);
          }}
          className="px-6 py-3 bg-white text-black font-black rounded-2xl"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (!currentSession) {
    return null;
  }

  // =======================================================================
  // UI: STATE WORKOUT (Zero-Click, Sweaty-Hand Friendly)
  // =======================================================================
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] text-white pb-24">
      
      {/* HEADER: Tanggal & Nama Rutinitas */}
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-emerald-400/75">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              {currentSession.routineName}
            </h1>
          </div>
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 px-4 py-3 text-sm text-zinc-300">
            {currentSession.exercises.length} Exercises • {currentSession.exercises.reduce((sum, ex) => sum + ex.targetSets, 0)} Sets
          </div>
        </div>
      </div>

      {/* KONTEN LATIHAN */}
      <div className="mx-auto max-w-5xl space-y-8 px-5 py-8">
        {currentSession.exercises.map((ex) => (
          <section key={ex.exerciseId} className="rounded-[2rem] border border-zinc-800 bg-zinc-950/85 p-5 shadow-[0_40px_120px_rgba(0,0,0,0.18)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black text-white">
                  {ex.exerciseName}
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Target: {ex.targetSets} Sets × {ex.targetReps} Reps @ {ex.targetWeight}kg
                </p>
              </div>
              {ex.intensityTag && (
                <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-black uppercase tracking-[0.25em] text-red-300">
                  ⚡ {ex.intensityTag}
                </span>
              )}
            </div>

            <div className="mt-6 space-y-3">
              {ex.realizedSets.map((set) => (
                <SetRowInput 
                  key={set.id} 
                  exerciseId={ex.exerciseId} 
                  setRecord={set} 
                />
              ))}
            </div>
          </section>
        ))}

        <section className="rounded-[2rem] border border-zinc-800 bg-zinc-950/85 p-5 shadow-[0_30px_70px_rgba(0,0,0,0.18)]">
          <p className="text-sm text-zinc-400">
            Use the check button after each set to keep your session clean. Once you finish all sets, tap the finish button to sync your progress and generate the next workout.
          </p>
          <button 
            onClick={handleFinish}
            disabled={isSyncing}
            className="mt-6 w-full rounded-3xl bg-white px-6 py-4 text-lg font-black text-black transition-transform duration-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-[0_20px_60px_rgba(255,255,255,0.15)]"
          >
            {isSyncing ? (
              <>
                <div className="w-5 h-5 rounded-full border-2 border-black border-t-transparent animate-spin"></div>
                SAVING DATA...
              </>
            ) : (
              'FINISH WORKOUT 🏁'
            )}
          </button>
        </section>
      </div>
    </main>
  );
}