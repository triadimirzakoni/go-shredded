'use client';
import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { e1rmSeries, predictE1rm, trackedExercises } from '@/lib/workout/analytics';
import type { WorkoutSession } from '@/types';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
const key = (id: string) => `gs:e1rm-goal:${id}`;

export default function E1rmChart({ sessions }: { sessions: WorkoutSession[] }) {
  const tracked = useMemo(() => trackedExercises(sessions), [sessions]);
  const [selected, setSelected] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const id = selected ?? tracked[0]?.exerciseId ?? null;

  useEffect(() => {
    if (!id) return;
    try { setTarget(window.localStorage.getItem(key(id)) ?? ''); } catch { setTarget(''); }
  }, [id]);

  const onTarget = (v: string) => {
    setTarget(v);
    try { if (id) window.localStorage.setItem(key(id), v); } catch { /* storage tidak tersedia */ }
  };

  const series = useMemo(() => (id ? e1rmSeries(sessions, id) : []), [sessions, id]);
  const targetNum = Number(target) > 0 ? Number(target) : undefined;
  const pred = useMemo(() => predictE1rm(series, targetNum, 4), [series, targetNum]);

  if (tracked.length === 0) {
    return <p className="text-sm text-zinc-500">Belum ada data beban. Selesaikan beberapa sesi dengan dumbbell untuk melihat e1RM.</p>;
  }

  const data: { label: string; e1rm?: number; proj?: number }[] = series.map((p) => ({ label: fmt(p.date), e1rm: p.e1rm }));
  if (pred.status !== 'insufficient' && pred.slopePerWeek > 0 && data.length) {
    data[data.length - 1].proj = data[data.length - 1].e1rm;
    for (let w = 1; w <= 4; w++) data.push({ label: `+${w}mgg`, proj: Math.round((pred.current + pred.slopePerWeek * w) * 10) / 10 });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {tracked.slice(0, 6).map((t) => (
          <button key={t.exerciseId} onClick={() => setSelected(t.exerciseId)}
            className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${t.exerciseId === id ? 'bg-emerald-500 text-black' : 'border border-zinc-800 bg-zinc-900 text-zinc-400'}`}>
            {t.name}
          </button>
        ))}
      </div>

      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fill: '#71717a', fontSize: 10 }} />
            <YAxis tick={{ fill: '#71717a', fontSize: 10 }} domain={['dataMin - 2', 'dataMax + 2']} />
            <Tooltip contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 12 }} />
            <Line type="monotone" dataKey="e1rm" name="e1RM (kg)" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} connectNulls />
            <Line type="monotone" dataKey="proj" name="Proyeksi" stroke="#a1a1aa" strokeWidth={2} strokeDasharray="5 5" dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <label htmlFor="e1rm-target" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Target e1RM</label>
        <input id="e1rm-target" type="number" inputMode="decimal" value={target} onChange={(e) => onTarget(e.target.value)} placeholder="kg"
          className="w-24 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm font-bold outline-none focus:border-emerald-500" />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-zinc-400">
        {pred.status === 'insufficient' && 'Butuh minimal 4 sesi dalam rentang 2 minggu untuk membuat prediksi.'}
        {pred.status === 'no_trend' && 'Belum ada tren naik yang jelas, jadi target belum bisa diprediksi.'}
        {pred.status === 'ok' && (
          <>
            Tren {pred.slopePerWeek > 0 ? '+' : ''}{pred.slopePerWeek} kg e1RM/minggu (keyakinan {Math.round(pred.r2 * 100)}%).
            {' '}Perkiraan 4 minggu lagi: <span className="font-bold text-white">{pred.projected} kg</span>.
            {targetNum && pred.weeksToTarget !== null && <> Target {targetNum} kg tercapai sekitar <span className="font-bold text-white">{pred.weeksToTarget} minggu</span> lagi.</>}
            {targetNum && pred.weeksToTarget === null && pred.current < targetNum && ' Dengan tren sekarang target ini masih jauh.'}
          </>
        )}
      </p>
      <p className="mt-1 text-[10px] text-zinc-600">e1RM adalah estimasi dari beban × reps, bukan hasil tes 1RM sungguhan. Prediksi hanya ekstrapolasi tren.</p>
    </div>
  );
}
