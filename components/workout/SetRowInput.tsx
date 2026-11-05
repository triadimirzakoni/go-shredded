'use client';
import { Check } from 'lucide-react';
import { formatLoad } from '@/lib/engine/loads';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import type { SetRecord } from '@/types';

interface Props { exerciseId: string; setRecord: SetRecord; isBand?: boolean }

const RIR_CHOICES: { label: string; value: number }[] = [
  { label: '0', value: 0 }, { label: '1', value: 1 }, { label: '2', value: 2 }, { label: '3+', value: 3 },
];

export default function SetRowInput({ exerciseId, setRecord, isBand = false }: Props) {
  const toggleSetComplete = useWorkoutStore((s) => s.toggleSetComplete);
  const updateSetRealization = useWorkoutStore((s) => s.updateSetRealization);
  const setRir = useWorkoutStore((s) => s.setRir);
  const g = setRecord.ghost;
  const done = setRecord.isCompleted;

  const field = (label: string, value: number, placeholder: string | number, key: 'actualWeight' | 'actualReps') => (
    <div className="relative flex flex-col items-center justify-center rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 p-2 transition-colors focus-within:border-emerald-500/50 sm:p-3">
      <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500 sm:text-[10px]">{label}</div>
      <input
        type="number" inputMode="decimal" value={value || ''} placeholder={String(placeholder)}
        onChange={(e) => updateSetRealization(exerciseId, setRecord.id, key, Number(e.target.value))}
        aria-label={`${label} set ${setRecord.setNumber}`}
        data-testid={`input-${key}-${setRecord.setNumber}`}
        className="w-full bg-transparent text-center text-base font-bold text-white outline-none placeholder:text-zinc-600 sm:text-lg"
      />
    </div>
  );

  return (
    <div className={`mb-3 rounded-[1.75rem] border p-4 transition-all duration-200 ${done ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-zinc-800 bg-zinc-950/90'}`}>
      <div className="flex items-center justify-between gap-4">
        <span className="text-[11px] font-black uppercase tracking-[0.35em] text-zinc-500">Set {setRecord.setNumber}</span>
        {setRecord.prs && (
          <span className="flex flex-wrap gap-1">
            {setRecord.prs.weight && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">🏆 Weight PR</span>}
            {setRecord.prs.rep && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">🏆 Rep PR</span>}
            {setRecord.prs.volume && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">🏆 Volume PR</span>}
          </span>
        )}
        {g && <span className="text-[10px] font-semibold text-zinc-500">Terakhir: {formatLoad(g.weight, isBand ? 'band' : 'kg')} × {g.reps}{g.rir !== null ? ` · RIR ${g.rir}` : ''}</span>}
      </div>

      <div className="mt-3 grid grid-cols-[1fr_1fr_72px] gap-2 sm:gap-3">
        {field(isBand ? 'Band 1-3' : 'KG', setRecord.actualWeight, g?.weight ?? 0, 'actualWeight')}
        {field('Reps', setRecord.actualReps, g?.reps ?? 0, 'actualReps')}
        <button
          onClick={() => toggleSetComplete(exerciseId, setRecord.id)} aria-label={done ? 'Batalkan set' : 'Selesaikan set'}
          className={`flex h-full w-full items-center justify-center rounded-[1.25rem] transition-all active:scale-90 ${done ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.35)]' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
        >
          <Check size={24} strokeWidth={3} />
        </button>
      </div>

      {/* RIR 1-tap: muncul setelah set selesai, tidak ada nilai default */}
      {done && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500/80">Sisa tenaga</span>
          <div className="flex flex-1 gap-1.5">
            {RIR_CHOICES.map((c) => (
              <button
                key={c.value} data-testid={`rir-${c.value}`} onClick={() => setRir(exerciseId, setRecord.id, c.value)}
                className={`flex-1 rounded-xl py-2 text-sm font-black transition-all active:scale-95 ${setRecord.rir === c.value ? 'bg-emerald-500 text-black' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'}`}
              >{c.label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
