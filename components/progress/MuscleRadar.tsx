'use client';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { MUSCLE_LABEL, MUSCLE_TARGETS, volumeStatus } from '@/lib/workout/analytics';

const STATUS = {
  under: { text: 'Di bawah minimum', cls: 'text-amber-400' },
  ok: { text: 'Cukup', cls: 'text-emerald-400' },
  high: { text: 'Tinggi', cls: 'text-red-400' },
} as const;

export default function MuscleRadar({ sets }: { sets: Record<string, number> }) {
  const muscles = Object.keys(MUSCLE_TARGETS);
  const data = muscles.map((m) => ({ muscle: MUSCLE_LABEL[m], actual: Math.round((sets[m] ?? 0) * 10) / 10, mev: MUSCLE_TARGETS[m].mev }));

  return (
    <div>
      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="70%">
            <PolarGrid stroke="#27272a" />
            <PolarAngleAxis dataKey="muscle" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
            <PolarRadiusAxis tick={false} axisLine={false} />
            <Radar name="Target minimum" dataKey="mev" stroke="#71717a" fill="#71717a" fillOpacity={0.15} />
            <Radar name="Set 7 hari" dataKey="actual" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
            <Tooltip contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 12 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {muscles.map((m) => {
          const v = sets[m] ?? 0;
          const st = STATUS[volumeStatus(v, m)];
          return (
            <li key={m} className="flex justify-between border-b border-zinc-900 py-1">
              <span className="text-zinc-400">{MUSCLE_LABEL[m]}</span>
              <span className={`font-bold ${st.cls}`}>{Math.round(v * 10) / 10} set · {st.text}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[10px] text-zinc-600">Set langsung dihitung 1, set tidak langsung 0,5. Target adalah titik awal umum, bukan hukum; sesuaikan dengan pemulihanmu.</p>
    </div>
  );
}
