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
    <div className="w-full h-64 bg-zinc-900 rounded-2xl p-4 border border-zinc-800">
      <h3 className="text-xs font-black text-zinc-500 uppercase mb-4 tracking-wider">
        Workout Volume Progression (kg)
      </h3>
      <div className="w-full h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPush" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="date" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#000', border: '1px solid #27272a', borderRadius: '8px' }}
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