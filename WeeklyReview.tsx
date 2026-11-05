'use client';
import { WeekSummary, weekNarrative } from '@/lib/workout/analytics';

const delta = (v: number | null) => (v === null ? '' : ` (${v > 0 ? '+' : ''}${v}%)`);

export default function WeeklyReview({ week }: { week: WeekSummary }) {
  const n = weekNarrative(week);
  const stat = (value: string, label: string) => (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-center">
      <p className="text-lg font-black text-white">{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">{label}</p>
    </div>
  );
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {stat(`${week.sessions}/${week.target}`, 'Sesi')}
        {stat(`${week.sets}${delta(week.setsChangePct)}`, 'Set')}
        {stat(`${week.tonnage.toLocaleString('id-ID')}${delta(week.tonnageChangePct)}`, 'Tonase (kg)')}
      </div>
      <p className="mt-4 text-sm font-semibold text-zinc-200">{n.headline}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-zinc-400">
        {n.notes.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}
