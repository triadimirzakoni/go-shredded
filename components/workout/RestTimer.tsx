'use client';
import { useEffect } from 'react';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { X } from 'lucide-react';

export default function RestTimer() {
  const { restTimer, isResting, tickTimer, adjustTimer, stopRestTimer } = useWorkoutStore();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isResting && restTimer > 0) {
      interval = setInterval(() => tickTimer(), 1000);
    } else if (restTimer === 0) {
      stopRestTimer();
    }
    return () => clearInterval(interval);
  }, [isResting, restTimer, tickTimer, stopRestTimer]);

  if (!isResting || restTimer <= 0) return null;

  const mins = Math.floor(restTimer / 60).toString().padStart(2, '0');
  const secs = (restTimer % 60).toString().padStart(2, '0');

  return (
    // 🟢 FIX: Naikkan bottom dari 24 ke 36
    <div data-testid="rest-timer" className="fixed bottom-36 left-1/2 z-50 flex w-[90%] max-w-sm -translate-x-1/2 items-center justify-between rounded-[2rem] bg-emerald-500 px-5 py-3 text-black shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition-all animate-in slide-in-from-bottom-10">
      <div className="flex items-center gap-3 text-2xl font-black tabular-nums tracking-tight">
        ⏱ {mins}:{secs}
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => adjustTimer(-10)} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/10 text-sm font-bold active:scale-95">-10</button>
        <button onClick={() => adjustTimer(30)} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/10 text-sm font-bold active:scale-95">+30</button>
        <button data-testid="rest-timer-stop" aria-label="Hentikan timer" onClick={stopRestTimer} className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-emerald-500 active:scale-95"><X size={18} strokeWidth={3}/></button>
      </div>
    </div>
  );
}