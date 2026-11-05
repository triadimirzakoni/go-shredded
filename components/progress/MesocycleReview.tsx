'use client';
import { useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { MesoSummary, mesoNarrative } from '@/lib/workout/analytics';

interface Narr { verdict: string; nextFocus: string[] }

export default function MesocycleReview({ summary }: { summary: MesoSummary }) {
  const [narr, setNarr] = useState<Narr>(() => mesoNarrative(summary));
  const [busy, setBusy] = useState(false);
  const [aiUsed, setAiUsed] = useState(false);

  const ask = async () => {
    setBusy(true);
    try {
      const res = await authFetch('/api/mesocycle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessions: summary.sessions, plannedSessions: summary.plannedSessions, adherencePct: summary.adherencePct, weeks: summary.weeks,
          avgRir: summary.avgRir, exercises: summary.exercises.slice(0, 8).map((e) => ({ name: e.name, changePct: e.changePct, sessions: e.sessions })),
          stalled: summary.stalled, underVolume: summary.underVolume,
        }),
      });
      if (res.ok) { setNarr((await res.json()) as Narr); setAiUsed(true); }
    } catch { /* tetap pakai narasi offline */ } finally { setBusy(false); }
  };

  const stat = (v: string, l: string) => (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-center">
      <p className="text-lg font-black text-white">{v}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">{l}</p>
    </div>
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {stat(`${summary.sessions}/${summary.plannedSessions}`, 'Sesi')}
        {stat(`${summary.adherencePct}%`, 'Kepatuhan')}
        {stat(summary.avgRir === null ? '-' : String(summary.avgRir), 'RIR rata-rata')}
      </div>

      {summary.exercises.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {summary.exercises.slice(0, 5).map((e) => (
            <li key={e.id} className="flex items-center justify-between text-xs">
              <span className="text-zinc-300">{e.name}</span>
              <span className={`font-black ${e.changePct > 0 ? 'text-emerald-400' : 'text-zinc-500'}`}>
                {e.first} → {e.last} kg ({e.changePct > 0 ? '+' : ''}{e.changePct}%)
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <p className="text-sm leading-relaxed text-zinc-200">{narr.verdict}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-zinc-400">
          {narr.nextFocus.map((f) => <li key={f}>{f}</li>)}
        </ul>
      </div>

      <button onClick={ask} disabled={busy || aiUsed || summary.sessions === 0}
        className="mt-3 w-full rounded-2xl border border-zinc-800 bg-zinc-900 py-3 text-xs font-black uppercase tracking-widest text-zinc-300 transition-all active:scale-95 disabled:opacity-50">
        {busy ? 'Coach menulis...' : aiUsed ? 'Ulasan Coach ditampilkan' : 'Minta ulasan Coach Titan'}
      </button>
    </div>
  );
}
