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
    <div className={`mb-3 rounded-[1.75rem] border p-4 shadow-[0_20px_60px_rgba(0,0,0,0.16)] transition-all duration-200 ${
      setRecord.isCompleted
        ? 'border-emerald-500/30 bg-emerald-500/10 shadow-[0_20px_90px_rgba(16,185,129,0.08)]'
        : 'border-zinc-800 bg-zinc-950/90'
    }`}>
      
      {/* Header Set */}
      <div className="flex items-center justify-between gap-4">
        <span className="text-[11px] font-black uppercase tracking-[0.35em] text-zinc-500">Set {setRecord.setNumber}</span>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] ${setRecord.isCompleted ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'}`}>
          {setRecord.isCompleted ? 'Completed' : 'Pending'}
        </span>
      </div>

      {/* Container Input Grid */}
      <div className="mt-4 grid gap-2 sm:gap-3 grid-cols-[1fr_1fr_1fr_60px] sm:grid-cols-[1fr_1fr_1fr_72px]">
        
        {/* Weight Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center justify-center transition-colors focus-within:border-emerald-500/50">
          <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 mb-1">KG</div>
          <input 
            type="number" 
            value={setRecord.actualWeight || ''} 
            placeholder="0"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualWeight', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-white outline-none placeholder:text-zinc-700"
          />
        </div>

        {/* Reps Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center justify-center transition-colors focus-within:border-emerald-500/50">
          <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 mb-1">Reps</div>
          <input 
            type="number" 
            value={setRecord.actualReps || ''} 
            placeholder="0"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualReps', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-white outline-none placeholder:text-zinc-700"
          />
        </div>

        {/* RIR Input */}
        <div className="rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 sm:p-3 relative flex flex-col items-center justify-center transition-colors focus-within:border-emerald-500/50">
          <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-500/70 mb-1">RIR</div>
          <input 
            type="number" min="0" max="5" 
            value={setRecord.rir ?? ''} 
            placeholder="-"
            onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'rir', Number(e.target.value))}
            className="w-full bg-transparent text-center text-base sm:text-lg font-bold text-emerald-400 outline-none placeholder:text-zinc-700"
          />
        </div>

        {/* Check Button */}
        <button
          onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
          className={`flex h-full w-full items-center justify-center rounded-[1.25rem] transition-all active:scale-90 ${
            setRecord.isCompleted 
              ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.35)]' 
              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
          }`}
        >
          <Check size={20} strokeWidth={3} />
        </button>
      </div>

    </div>
  );
}