'use client';
import VolumeChart from '@/components/progress/VolumeChart';
import { History, Target, ArrowLeft, Maximize, Activity } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function ProgressPage() {
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMetrics() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Ambil semua data metrik user, urutkan dari yang terlama
        const { data } = await supabase
          .from('body_metrics')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: true });
        if (data) setMetrics(data);
      }
      setLoading(false);
    }
    loadMetrics();
  }, []);

  // Logika: Cari foto pertama (Day 1) dan foto terakhir (Current)
  const photos = metrics.filter(m => m.photo_url);
  const day1Photo = photos.length > 0 ? photos[0].photo_url : null;
  const latestPhoto = photos.length > 1 ? photos[photos.length - 1].photo_url : day1Photo;
  
  // Ambil metrik BB terbaru
  const latestWeight = metrics.length > 0 ? metrics[metrics.length - 1].body_weight : '--';

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] text-white pb-28">
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <h1 className="text-xl font-black text-white ml-2">Dashboard</h1>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5">
        
        {/* STATS */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
            <Activity className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Current Bodyweight</p>
            <p className="mt-2 text-3xl font-black text-white">{latestWeight} <span className="text-lg text-zinc-500">kg</span></p>
          </div>
          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
            <Target className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Current Streak</p>
            <p className="mt-2 text-3xl font-black text-white">🔥 Active</p>
          </div>
        </div>

        {/* GRAFIK VOLUME YG TADI KITA BUAT */}
        <VolumeChart />

        {/* 📸 TRANSFORMATION PHOTOS */}
        <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
          <h3 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-zinc-500">
            <History size={16} /> Transformation
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {/* Foto Day 1 */}
            <div className="relative flex aspect-[3/4] items-center justify-center rounded-[1.25rem] border border-zinc-800 bg-zinc-900/80 overflow-hidden">
              <div className="absolute top-2 left-2 z-10 rounded-md bg-black/60 px-2 py-1 text-[10px] font-bold">DAY 1</div>
              {day1Photo ? (
                <img src={day1Photo} alt="Day 1" className="h-full w-full object-cover" />
              ) : (
                <span className="text-zinc-500 text-xs">No Photo</span>
              )}
            </div>
            
            {/* Foto Current */}
            <div className="relative flex aspect-[3/4] items-center justify-center rounded-[1.25rem] border border-emerald-500/30 bg-emerald-500/10 overflow-hidden">
              <div className="absolute top-2 left-2 z-10 rounded-md bg-emerald-500 px-2 py-1 text-[10px] font-bold text-black">LATEST</div>
              {latestPhoto ? (
                <img src={latestPhoto} alt="Latest" className="h-full w-full object-cover" />
              ) : (
                <span className="text-emerald-500/50 text-xs">No Photo</span>
              )}
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}