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
    <main className="min-h-screen bg-black text-white pb-24">
      
      {/* HEADER: Tanggal & Nama Rutinitas */}
      <div className="sticky top-0 bg-black/80 backdrop-blur-md z-10 p-4 border-b border-zinc-800">
        <p className="text-sm text-zinc-400 font-semibold uppercase tracking-wider">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
        </p>
        <h1 className="text-2xl font-black text-white mt-1">
          {currentSession.routineName}
        </h1>
      </div>

      {/* KONTEN LATIHAN */}
      <div className="p-4 space-y-10 max-w-md mx-auto">
        {currentSession.exercises.map((ex) => (
          <div key={ex.exerciseId} className="space-y-3">
            
            {/* Judul & Info Target per Latihan */}
            <div className="mb-4">
              <h2 className="text-xl font-bold text-white flex justify-between items-center">
                {ex.exerciseName}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Target: {ex.targetSets} Sets × {ex.targetReps} Reps @ {ex.targetWeight}kg
              </p>
              
              {/* Badge Intensitas Tambahan (Jika sudah level max) */}
              {ex.intensityTag && (
                <span className="inline-block mt-2 px-2 py-1 bg-red-500/20 text-red-400 text-xs font-black rounded-md uppercase tracking-wide border border-red-500/30">
                  ⚡ {ex.intensityTag}
                </span>
              )}
            </div>

            {/* List Input Baris per Set */}
            {ex.realizedSets.map((set) => (
              <SetRowInput 
                key={set.id} 
                exerciseId={ex.exerciseId} 
                setRecord={set} 
              />
            ))}
          </div>
        ))}

        {/* TOMBOL FINISH RAKSASA */}
        <button 
          onClick={handleFinish}
          disabled={isSyncing}
          className="w-full py-5 mt-8 bg-white text-black text-lg font-black rounded-2xl active:scale-95 transition-transform disabled:opacity-50 disabled:scale-100 flex justify-center items-center gap-2 shadow-[0_0_40px_rgba(255,255,255,0.15)]"
        >
          {isSyncing ? (
            <>
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              SAVING DATA...
            </>
          ) : (
            'FINISH WORKOUT 🏁'
          )}
        </button>
      </div>
    </main>
  );
}