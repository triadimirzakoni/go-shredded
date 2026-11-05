'use client';
import { useState } from 'react';
import type { Readiness } from '@/types';

interface Props { onSubmit: (r: Readiness) => Promise<void> | void; disabled?: boolean }

export default function ReadinessForm({ onSubmit, disabled }: Props) {
  const [r, setR] = useState<Readiness>({ sleepHours: 7, soreness: 3, stress: 3 });
  const [busy, setBusy] = useState(false);

  const slider = (label: string, key: keyof Readiness, min: number, max: number, step: number, unit: string) => (
    <label className="block">
      <div className="mb-1 flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-500">
        <span>{label}</span><span className="text-white">{r[key]}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={r[key]} className="w-full accent-emerald-500"
        onChange={(e) => setR({ ...r, [key]: Number(e.target.value) })} />
    </label>
  );

  return (
    <div className="mt-6 space-y-4 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/50 p-5">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500">Cek kesiapan (opsional)</p>
      {slider('Tidur semalam', 'sleepHours', 0, 12, 0.5, ' jam')}
      {slider('Nyeri otot', 'soreness', 1, 10, 1, '/10')}
      {slider('Stres', 'stress', 1, 10, 1, '/10')}
      <button
        data-testid="readiness-submit"
        disabled={busy || disabled}
        onClick={async () => { setBusy(true); try { await onSubmit(r); } finally { setBusy(false); } }}
        className="w-full rounded-2xl border border-emerald-500/40 bg-emerald-500/10 py-3 text-xs font-black uppercase tracking-widest text-emerald-300 transition-all active:scale-95 disabled:opacity-50"
      >{busy ? 'Menyesuaikan...' : 'Sesuaikan latihan hari ini'}</button>
    </div>
  );
}
