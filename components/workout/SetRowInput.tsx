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

      {/* Weight Input */}
      <div className="relative flex-1 rounded-xl bg-zinc-900/80 px-2 py-2 sm:px-3">
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-zinc-500 sm:text-[10px]">kg</span>
        <input 
          type="number" 
          value={setRecord.actualWeight || ''}
          placeholder="0"
          onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualWeight', Number(e.target.value))}
          className="w-full bg-transparent text-center text-lg font-bold text-white outline-none placeholder:text-zinc-700"
        />
      </div>

      <span className="text-sm font-black text-zinc-600">×</span>

      {/* Reps Input */}
      <div className="relative flex-1 rounded-xl bg-zinc-900/80 px-2 py-2 sm:px-3">
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-zinc-500 sm:text-[10px]">reps</span>
        <input 
          type="number" 
          value={setRecord.actualReps || ''}
          placeholder="0"
          onChange={(e) => updateSetRealization(exerciseId, setRecord.id, 'actualReps', Number(e.target.value))}
          className="w-full bg-transparent text-center text-lg font-bold text-white outline-none placeholder:text-zinc-700"
        />
      </div>

      {/* Check Button */}
      <button
        onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all active:scale-90 sm:h-12 sm:w-12 ${
          setRecord.isCompleted 
            ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.25)]' 
            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
        }`}
      >
        <Check size={20} strokeWidth={3} />
      </button>
    </div>
  );
}