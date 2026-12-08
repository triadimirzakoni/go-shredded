'use client';
import { SPLIT_STYLES, SESSION_LABEL, splitFor, type SplitStyle } from '@/lib/workout/templates';

interface Props { value: SplitStyle; onChange: (s: SplitStyle) => void; days: number }

/** Standar (ada leg day) atau fokus badan atas dengan kaki minimal, plus pratinjau siklusnya. */
export default function SplitStylePicker({ value, onChange, days }: Props) {
  const current = SPLIT_STYLES.find((s) => s.value === value)!;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {SPLIT_STYLES.map((s) => (
          <button key={s.value} type="button" data-testid={`style-${s.value}`} aria-pressed={value === s.value} onClick={() => onChange(s.value)}
            className={`rounded-2xl px-3 py-2.5 text-xs font-black transition-all active:scale-95 ${value === s.value ? 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'}`}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-zinc-500">{current.hint}</p>
      {days >= 2 && (
        <p data-testid="split-preview" className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs font-bold text-emerald-400">
          {days} hari · Split: {splitFor(days, value).map((t) => SESSION_LABEL[t]).join(' → ')}
        </p>
      )}
    </div>
  );
}
