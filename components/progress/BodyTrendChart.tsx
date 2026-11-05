'use client';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BodyMetric } from '@/types';

const SERIES = [
  { key: 'body_weight', name: 'Berat (kg)', color: '#10b981', axis: 'left' },
  { key: 'waist', name: 'Pinggang (cm)', color: '#f59e0b', axis: 'right' },
  { key: 'chest', name: 'Dada (cm)', color: '#60a5fa', axis: 'right' },
  { key: 'arm', name: 'Lengan (cm)', color: '#f472b6', axis: 'right' },
] as const;

export default function BodyTrendChart({ metrics }: { metrics: BodyMetric[] }) {
  const data = metrics.map((m) => ({
    label: new Date(m.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
    body_weight: m.body_weight, waist: m.waist, chest: m.chest, arm: m.arm,
  }));
  const active = SERIES.filter((s) => data.filter((d) => d[s.key] !== null && d[s.key] !== undefined).length >= 2);

  if (active.length === 0) {
    return <p className="text-sm text-zinc-500">Catat berat badan atau lingkar tubuh minimal 2 kali (di halaman rapor setelah latihan) untuk melihat tren.</p>;
  }
  return (
    <div style={{ width: '100%', height: 240 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 0, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fill: '#71717a', fontSize: 10 }} />
          <YAxis yAxisId="left" tick={{ fill: '#71717a', fontSize: 10 }} domain={['dataMin - 1', 'dataMax + 1']} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: '#71717a', fontSize: 10 }} domain={['dataMin - 2', 'dataMax + 2']} />
          <Tooltip contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {active.map((s) => (
            <Line key={s.key} yAxisId={s.axis} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
