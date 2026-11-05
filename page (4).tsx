'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useFetchTodayWorkout } from '@/hooks/useFetchTodayWorkout';
import { useSyncRealization, useAutosave } from '@/hooks/useSyncRealization';
import ReadinessForm from '@/components/workout/ReadinessForm';
import RecoveryCard from '@/components/workout/RecoveryCard';
import { explainDecision, techniqueLabel } from '@/lib/engine/explain';
import { formatLoad } from '@/lib/engine/loads';
import type { Readiness } from '@/types';
import SetRowInput from '@/components/workout/SetRowInput';
import RestTimer from '@/components/workout/RestTimer';
import { CheckCircle2, Zap, Moon, Activity, Flame, ArrowRight, Shield } from 'lucide-react';

export default function Home() {
  const { currentSession, startSession, finishWorkout, planMeta } = useWorkoutStore();
  const { fetchWorkout, isLoading, error } = useFetchTodayWorkout();
  const { finish, submitReadiness } = useSyncRealization();
  useAutosave();
  const [readinessNote, setReadinessNote] = useState<string | null>(null);
  const [readinessDone, setReadinessDone] = useState(false);
  
  const [isSyncing, setIsSyncing] = useState(false);
  const [isStarted, setIsStarted] = useState(false); // State untuk memisahkan "Lobby" dan "Arena"
  const router = useRouter();

  // Greeting berdasarkan waktu (Pagi/Siang/Malam)
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';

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
      await finish(currentSession);
      finishWorkout();
      router.push('/review');
    } catch (error) {
      console.error("Gagal menyelesaikan workout:", error);
      alert("Terjadi kesalahan jaringan.");
      setIsSyncing(false);
    }
  };

  const handleReadiness = async (r: Readiness) => {
    if (!currentSession) return;
    try {
      const { session, note } = await submitReadiness(currentSession, r);
      startSession(session);
      setReadinessNote(note ?? 'Kondisimu oke, target hari ini tidak diubah.');
      setReadinessDone(true);
    } catch (e) {
      console.error(e);
      setReadinessNote('Gagal menyimpan kesiapan, latihan tetap bisa dimulai.');
    }
  };

  // ------------------------------------------------------------------
  // UI: STATE LOADING / ERROR
  // ------------------------------------------------------------------
  if (isLoading || (!currentSession && !error)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-zinc-800 border-t-emerald-500"></div>
        <p className="animate-pulse text-[10px] font-black uppercase tracking-widest text-zinc-500">Coach Titan is preparing your plan...</p>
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
          Coach Titan bangga padamu. Ototmu butuh waktu untuk recovery. Istirahatlah, makan protein yang cukup, dan sampai jumpa besok.
        </p>
        
        <div className="mt-12 flex w-full max-w-xs flex-col gap-3">
          <button onClick={() => router.push('/review')} className="rounded-2xl bg-white py-4 font-black uppercase tracking-widest text-black shadow-lg transition-all active:scale-95">
            See Coach Report
          </button>
          <button onClick={() => router.push('/history')} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 py-4 font-black uppercase tracking-widest text-white transition-all active:scale-95 hover:bg-zinc-800">
            View History
          </button>
        </div>
      </main>
    );
  }

  // Kalkulasi Progress
  const totalSets = currentSession.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
  const completedSets = currentSession.exercises.reduce((sum, ex) => sum + ex.realizedSets.filter(s => s.isCompleted).length, 0);
  const progressPercent = Math.round((completedSets / Math.max(1, totalSets)) * 100);
  
  // Jika user sudah mencentang minimal 1 set, otomatis anggap sudah "Started" (berguna kalau user ter-refresh)
  const hasStartedAnySet = completedSets > 0;

  // ------------------------------------------------------------------
  // UI: THE LOBBY (PRE-WORKOUT SUMMARY)
  // ------------------------------------------------------------------
  if (!isStarted && !hasStartedAnySet) {
    // Dynamic Coach Quote
    const coachQuote = (currentSession.sessionType === 'Legs' || currentSession.sessionType === 'Lower') 
      ? "Mental adalah kunci hari ini. Never skip leg day!"
      : currentSession.sessionType === 'Pull' 
      ? "Fokus pada kontraksi punggungmu. Tarik dengan siku, bukan telapak tangan."
      : "Target beban hari ini menantang. Jaga form press-mu tetap solid.";

    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_60%),_#020617] p-5 text-white pb-32">
        <div className="mx-auto max-w-2xl pt-8">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500">{greeting}, Athlete</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Ready to crush it?</h1>

          {/* Recovery nyata dari riwayat latihan */}
          {planMeta?.choice && <RecoveryCard choice={planMeta.choice} />}

          {/* Readiness nyata (bukan angka dummy) */}
          {!readinessDone
            ? <ReadinessForm onSubmit={handleReadiness} />
            : <p data-testid="readiness-result" className="mt-6 rounded-[1.5rem] border border-emerald-500/20 bg-emerald-500/5 p-5 text-sm text-zinc-300">{readinessNote}</p>}

          {/* Coach Titan Message */}
          <div className="mt-6 overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-900/80 p-6 relative">
            <div className="absolute -right-4 -top-4 opacity-5"><Shield size={120} /></div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-black">
                <Shield size={20} className="fill-current" />
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-widest text-white">Coach Titan</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">AI Head Coach</p>
              </div>
            </div>
            <p className="mt-5 text-sm font-medium leading-relaxed text-zinc-300 relative z-10 italic">
              "{coachQuote}"
            </p>
          </div>

          {/* Routine Summary */}
          <div className="mt-6 rounded-[1.5rem] border border-zinc-800 bg-black p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Today's Focus</p>
              <p className="mt-1 flex items-center gap-2 text-lg font-black text-white">
                <Flame size={18} className="text-orange-500" /> {currentSession.routineName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-white">{currentSession.exercises.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Exercises</p>
            </div>
          </div>

          {/* Action Button: 🟢 FIX bottom-[65px] */}
          <div className="fixed bottom-[65px] left-0 w-full border-t border-zinc-800 bg-zinc-950/90 p-4 pb-safe backdrop-blur-xl z-40">
            <button 
              data-testid="start-workout"
              onClick={() => setIsStarted(true)}
              className="mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black shadow-[0_0_40px_rgba(255,255,255,0.15)] transition-all active:scale-[0.98]"
            >
              Start Workout <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ------------------------------------------------------------------
  // UI: THE ARENA (ACTIVE WORKOUT STATE)
  // ------------------------------------------------------------------
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.05),_transparent_40%),_#020617] pb-40 text-white animate-in fade-in duration-500">
      
      {/* HEADER: Progress Bar & Title */}
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-xl">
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
                <div className="mt-2 flex items-center gap-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                    Target: <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-300">{formatLoad(ex.targetWeight, ex.equipmentType === 'Resistance Band' ? 'band' : 'kg')} × {ex.targetReps} <span className="text-zinc-500">({ex.repMin}-{ex.repMax})</span></span>
                  </p>
                </div>
                {ex.decision && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{explainDecision(ex.decision, ex.exerciseName, ex.equipmentType === 'Resistance Band' ? 'band' : 'kg')}</p>
                )}
                {ex.cue && <p className="mt-1 text-[11px] italic text-zinc-600">Cue: {ex.cue}</p>}
              </div>
              {ex.technique && (
                <span className="inline-flex w-max items-center rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-red-400">
                  ⚡ {techniqueLabel(ex.technique)}
                </span>
              )}
            </div>

            <div className="space-y-1">
              {ex.realizedSets.map((set) => (
                <SetRowInput key={set.id} exerciseId={ex.exerciseId} setRecord={set} isBand={ex.equipmentType === 'Resistance Band'} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* FLOATING TIMER */}
      <RestTimer />

      {/* STICKY FINISH BAR: 🟢 FIX bottom-[65px] */}
      <div className="fixed bottom-[65px] z-40 w-full border-t border-zinc-800 bg-zinc-950/95 p-4 pb-safe backdrop-blur-xl">
        <div className="mx-auto max-w-5xl">
          <button 
            data-testid="finish-workout"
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