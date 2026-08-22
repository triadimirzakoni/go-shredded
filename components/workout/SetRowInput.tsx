'use client';
import { Check } from 'lucide-react';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { SetRecord } from '@/types';

interface Props {
  exerciseId: string;
  setRecord: SetRecord;
}

export default function SetRowInput({ exerciseId, setRecord }: Props) {
  const { toggleSetComplete, updateSetRealization } = useWorkoutStore();

  return (
    <div className={`flex items-center gap-2 rounded-2xl p-1.5 transition-all duration-200 sm:gap-3 ${
      setRecord.isCompleted ? 'bg-emerald-500/10' : 'hover:bg-zinc-900/50'
    }`}>
      {/* Set Number */}
      <div className="w-8 text-center text-xs font-black text-zinc-500 sm:w-10">
        {setRecord.setNumber}
      </div>

{/* Container Input: Grid diubah jadi 3 kolom input + 1 tombol */}
      <div className="mt-4 grid gap-2 sm:gap-3 grid-cols-[1fr_1fr_1fr_60px] sm:grid-cols-[1fr_1fr_1fr_72px]">
        
        {/* Weight Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center">
          <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-1">KG</div>
          <input 
            type="number" value={setRecord.actualWeight || ''} placeholder="0"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualWeight', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-white outline-none"
          />
        </div>

        {/* Reps Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center">
          <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-1">Reps</div>
          <input 
            type="number" value={setRecord.actualReps || ''} placeholder="0"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualReps', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-white outline-none"
          />
        </div>

        {/* 🟢 NEW: RIR Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center">
          <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-emerald-500/70 mb-1">RIR</div>
          <input 
            type="number" min="0" max="5" value={setRecord.rir ?? ''} placeholder="-"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'rir', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-emerald-400 outline-none"
          />
        </div>

        {/* Check Button */}
        <button
          onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
          className={`flex h-full w-full items-center justify-center rounded-[1.25rem] transition-all active:scale-95 ${setRecord.isCompleted ? 'bg-emerald-500 text-black shadow-[0_0_18px_rgba(16,185,129,0.35)]' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'}`}
        >
          <Check size={24} strokeWidth={3} />
        </button>
      </div>  );
}