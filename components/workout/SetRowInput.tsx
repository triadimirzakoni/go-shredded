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
    <div className={`flex items-center justify-between p-3 mb-2 rounded-xl border-2 transition-all duration-200 ${
      setRecord.isCompleted 
        ? 'bg-green-500/10 border-green-500/50' 
        : 'bg-zinc-900 border-zinc-800'
    }`}>
      
      {/* Label Set */}
      <div className="w-12 text-center font-bold text-zinc-400">
        Set {setRecord.setNumber}
      </div>

      {/* Adjust Weight */}
      <div className="flex items-center gap-2">
        <button onClick={() => handleAdjust('actualWeight', -1)} className="p-2 bg-zinc-800 rounded-lg active:scale-95"><Minus size={16} /></button>
        <span className="w-12 text-center font-bold">{setRecord.actualWeight}kg</span>
        <button onClick={() => handleAdjust('actualWeight', 1)} className="p-2 bg-zinc-800 rounded-lg active:scale-95"><Plus size={16} /></button>
      </div>

      {/* Adjust Reps */}
      <div className="flex items-center gap-2">
        <button onClick={() => handleAdjust('actualReps', -1)} className="p-2 bg-zinc-800 rounded-lg active:scale-95"><Minus size={16} /></button>
        <span className="w-8 text-center font-bold">{setRecord.actualReps}</span>
        <button onClick={() => handleAdjust('actualReps', 1)} className="p-2 bg-zinc-800 rounded-lg active:scale-95"><Plus size={16} /></button>
      </div>

      {/* BIG CHECK BUTTON (Frictionless) */}
      <button 
        onClick={() => toggleSetComplete(exerciseId, setRecord.id)}
        className={`w-14 h-14 flex items-center justify-center rounded-xl active:scale-90 transition-all ${
          setRecord.isCompleted ? 'bg-green-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-zinc-800 text-zinc-500'
        }`}
      >
        <Check size={28} strokeWidth={3} />
      </button>
    </div>
  );
}