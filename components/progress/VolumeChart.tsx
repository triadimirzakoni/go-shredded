// ==========================================
// src/components/progress/VolumeChart.tsx
// ==========================================
'use client';

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// Mock Data: Total Volume (Beban x Reps x Sets) per minggu
const data = [
  { date: 'W1', pushVolume: 4200, pullVolume: 3800 },
  { date: 'W2', pushVolume: 4500, pullVolume: 4100 },
  { date: 'W3', pushVolume: 4800, pullVolume: 4050 }, // Pull drop sedikit
  { date: 'W4', pushVolume: 5200, pullVolume: 4600 },
  { date: 'W5', pushVolume: 5400, pullVolume: 4900 },
];

export default function VolumeChart() {
  return (
    <div className="w-full rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">
          Workout Volume Progression (kg)
        </h3>
        <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-emerald-400">
          Trending up
        </div>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPush" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
              itemStyle={{ color: '#fff', fontSize: '12px' }}
            />
            <Area
              type="monotone"
              dataKey="pushVolume"
              stroke="#22c55e"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorPush)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}