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
    <div className={`grid gap-4 p-4 mb-3 rounded-[1.75rem] border transition-all duration-200 ${
      setRecord.isCompleted 
        ? 'bg-emerald-500/10 border-emerald-500/30 shadow-[0_20px_90px_rgba(16,185,129,0.08)]' 
        : 'bg-zinc-950 border-zinc-800'
    }`}>

      <div className="flex items-center justify-between gap-4">
        <span className="text-xs uppercase tracking-[0.35em] text-zinc-500">Set {setRecord.setNumber}</span>
        <span className="text-xs font-semibold text-zinc-400">{setRecord.isCompleted ? 'Completed' : 'Pending'}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_72px]">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/85 p-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Weight</div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => handleAdjust('actualWeight', -1)} className="grid place-items-center w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Minus size={16} /></button>
            <span className="min-w-[3rem] text-center text-lg font-bold text-white">{setRecord.actualWeight}kg</span>
            <button onClick={() => handleAdjust('actualWeight', 1)} className="grid place-items-center w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Plus size={16} /></button>
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/85 p-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Reps</div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => handleAdjust('actualReps', -1)} className="grid place-items-center w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Minus size={16} /></button>
            <span className="min-w-[2rem] text-center text-lg font-bold text-white">{setRecord.actualReps}</span>
            <button onClick={() => handleAdjust('actualReps', 1)} className="grid place-items-center w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-200 transition hover:bg-zinc-700 active:scale-95"><Plus size={16} /></button>
          </div>
        </div>

        <button 
          onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
          className={`w-full sm:w-14 h-14 flex items-center justify-center rounded-3xl active:scale-95 transition-all ${
            setRecord.isCompleted ? 'bg-emerald-500 text-black shadow-[0_0_18px_rgba(16,185,129,0.35)]' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
          }`}
        >
          <Check size={24} strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}