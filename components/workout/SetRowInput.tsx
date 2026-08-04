// ==========================================
// src/components/workout/SetRowInput.tsx
// ==========================================
'use client';
import { Minus, Plus, Check } from 'lucide-react';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { SetRecord } from '@/types';

interface Props {
  exerciseId: string;
  setRecord: SetRecord;
}

export default function SetRowInput({ exerciseId, setRecord }: Props) {
  const { toggleSetComplete, updateSetRealization } = useWorkoutStore();

  const handleAdjust = (field: 'actualWeight' | 'actualReps', delta: number) => {
    const currentValue = setRecord[field];
    updateSetRealization(exerciseId, setRecord.id, field, currentValue + delta);
  };

  return (
    <div className={`mb-3 rounded-[1.75rem] border p-4 shadow-[0_20px_60px_rgba(0,0,0,0.16)] transition-all duration-200 ${
      setRecord.isCompleted
        ? 'border-emerald-500/30 bg-emerald-500/10 shadow-[0_20px_90px_rgba(16,185,129,0.08)]'
        : 'border-zinc-800 bg-zinc-950/90'
    }`}>
      <div className="flex items-center justify-between gap-4">
        <span className="text-[11px] font-black uppercase tracking-[0.35em] text-zinc-500">Set {setRecord.setNumber}</span>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] ${setRecord.isCompleted ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'}`}>
          {setRecord.isCompleted ? 'Completed' : 'Pending'}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_72px]">
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Weight</div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => handleAdjust('actualWeight', -1)} className="grid h-11 w-11 place-items-center rounded-2xl border border-zinc-700 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Minus size={16} /></button>
            <span className="min-w-[3rem] text-center text-lg font-bold text-white">{setRecord.actualWeight}kg</span>
            <button onClick={() => handleAdjust('actualWeight', 1)} className="grid h-11 w-11 place-items-center rounded-2xl border border-zinc-700 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Plus size={16} /></button>
          </div>
        </div>

        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Reps</div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => handleAdjust('actualReps', -1)} className="grid h-11 w-11 place-items-center rounded-2xl border border-zinc-700 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Minus size={16} /></button>
            <span className="min-w-[2rem] text-center text-lg font-bold text-white">{setRecord.actualReps}</span>
            <button onClick={() => handleAdjust('actualReps', 1)} className="grid h-11 w-11 place-items-center rounded-2xl border border-zinc-700 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Plus size={16} /></button>
          </div>
        </div>

        <button
          onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
          className={`flex h-14 w-full items-center justify-center rounded-[1.25rem] transition-all active:scale-95 sm:w-14 ${setRecord.isCompleted ? 'bg-emerald-500 text-black shadow-[0_0_18px_rgba(16,185,129,0.35)]' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'}`}
        >
          <Check size={24} strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}