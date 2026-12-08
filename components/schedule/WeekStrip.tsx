'use client';
import { Check } from 'lucide-react';
import { weekDone, weekStreak, weekStrip, type DayRecord } from '@/lib/workout/schedule';

interface Props { days: number[]; records: DayRecord[]; now?: Date }

/** Minggu ini dalam satu baris: ✓ = selesai, lingkaran = hari latihan, titik = istirahat. */
export default function WeekStrip({ days, records, now = new Date() }: Props) {
  if (!days.length) return null;
  const cells = weekStrip(days, records, now);
  const done = weekDone(records, now);
  const streak = weekStreak(days, records, now);

  return (
    <div data-testid="week-strip" className="mt-6 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="mb-3 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em]">
        <span className="text-zinc-500">Minggu ini · <span className="text-white">{done}/{days.length}</span></span>
        {streak > 0 && <span data-testid="week-streak" className="text-amber-400">🔥 {streak} minggu beruntun</span>}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((c) => {
          const missed = c.planned && c.isPast && !c.done;
          const ring = c.isToday ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-zinc-950' : '';
          const body = c.done
            ? 'bg-emerald-500 text-black'
            : c.planned
              ? missed || c.skipped ? 'border border-zinc-700 text-zinc-600' : 'border-2 border-emerald-500/60 text-emerald-300'
              : 'text-zinc-700';
          return (
            <div key={c.date} className="flex flex-col items-center gap-1.5">
              <span className={`text-[10px] font-bold ${c.isToday ? 'text-white' : 'text-zinc-500'}`}>{c.short}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-black ${body} ${ring}`}
                title={c.done ? 'Selesai' : c.skipped ? 'Dilewati' : c.planned ? 'Hari latihan' : 'Istirahat'}>
                {c.done ? <Check size={16} strokeWidth={3} /> : c.planned ? (c.skipped || missed ? '–' : '') : '·'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
