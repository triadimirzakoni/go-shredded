'use client';
import { MAX_DAYS, WEEKDAYS, sortDays } from '@/lib/workout/schedule';

interface Props { value: number[]; onChange: (days: number[]) => void }

/** Pilih hari latihan (2–6 hari). Hari ke-7 ditolak agar tetap ada hari istirahat. */
export default function DayPicker({ value, onChange }: Props) {
  const toggle = (d: number) => {
    if (value.includes(d)) onChange(value.filter((x) => x !== d));
    else if (value.length < MAX_DAYS) onChange(sortDays([...value, d]));
  };
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {WEEKDAYS.map((w) => {
        const on = value.includes(w.day);
        return (
          <button key={w.day} type="button" data-testid={`day-${w.day}`} aria-pressed={on} aria-label={w.long} onClick={() => toggle(w.day)}
            className={`rounded-xl py-2.5 text-xs font-black transition-all active:scale-95 ${on ? 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'}`}>
            {w.short}
          </button>
        );
      })}
    </div>
  );
}
