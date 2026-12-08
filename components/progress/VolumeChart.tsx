// ==========================================
// src/components/progress/VolumeChart.tsx
// ==========================================
'use client';

import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '@/lib/supabase';
import { currentUser } from '@/lib/workout/clientData';

export default function VolumeChart() {
  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchRealVolumeData() {
      try {
        const user = await currentUser();
        if (!user) return;

        // Ambil semua sesi selesai beserta datanya
        const { data: sessions, error } = await supabase
          .from('workout_sessions')
          .select(`
            date,
            exercise_targets (
              set_records (actual_weight, actual_reps, is_completed)
            )
          `)
          .eq('user_id', user.id)
          .eq('is_finished', true)
          .order('date', { ascending: true })
          .limit(10); // Ambil 10 sesi terakhir

        if (error) throw error;

        if (sessions && sessions.length > 0) {
          // Olah data: Hitung (Weight x Reps) untuk semua set yang is_completed = true
          const formattedData = sessions.map((session: any, index: number) => {
            let totalVolume = 0;
            
            session.exercise_targets.forEach((target: any) => {
              target.set_records.forEach((set: any) => {
                if (set.is_completed) {
                  // Jika bodyweight (0kg), kita anggap 1 rep = 1 poin volume agar grafiknya tidak kosong
                  const weight = set.actual_weight > 0 ? set.actual_weight : 1; 
                  totalVolume += weight * set.actual_reps;
                }
              });
            });

            const dateObj = new Date(session.date);
            return {
              date: `${dateObj.getDate()}/${dateObj.getMonth() + 1}`,
              pushVolume: totalVolume
            };
          });

          setChartData(formattedData);
        }
      } catch (error) {
        console.error("Gagal mengambil data chart", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchRealVolumeData();
  }, []);

  if (isLoading) {
    return <div className="h-64 w-full rounded-[1.5rem] bg-zinc-900/50 animate-pulse border border-zinc-800 flex items-center justify-center text-zinc-500 text-xs">Loading Chart Data...</div>;
  }

  if (chartData.length === 0) {
    return <div className="h-64 w-full rounded-[1.5rem] bg-zinc-950/85 border border-zinc-800 p-4 flex items-center justify-center text-zinc-500 text-xs text-center">Belum ada data latihan yang selesai untuk membentuk grafik.</div>;
  }

  return (
    <div className="w-full rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Total Volume Lifted (kg)</h3>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }} itemStyle={{ color: '#fff', fontSize: '12px' }} />
            <Area type="monotone" dataKey="pushVolume" stroke="#22c55e" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}