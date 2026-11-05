'use client';
import VolumeChart from '@/components/progress/VolumeChart';
import E1rmChart from '@/components/progress/E1rmChart';
import MuscleRadar from '@/components/progress/MuscleRadar';
import BodyTrendChart from '@/components/progress/BodyTrendChart';
import PhotoCompare from '@/components/progress/PhotoCompare';
import MesocycleReview from '@/components/progress/MesocycleReview';
import WeeklyReview from '@/components/progress/WeeklyReview';
import { History, Target, Activity, TrendingUp, Radar, Scale, Layers, CalendarDays } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { resolvePhotoUrls } from '@/lib/photos';
import { fetchFinished, fetchMesocycleReview, loadLoads } from '@/lib/workout/repository';
import { MesoSummary, muscleSetsInWindow, summarizeMesocycle, summarizeWeek } from '@/lib/workout/analytics';
import type { BodyMetric, WorkoutSession } from '@/types';

const card = 'rounded-[1.5rem] border border-zinc-800 bg-zinc-950/85 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)]';
const title = 'mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-zinc-500';

function Section({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h3 className={title}>{icon} {label}</h3>
      {children}
    </section>
  );
}

export default function ProgressPage() {
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [finished, setFinished] = useState<WorkoutSession[]>([]);
  const [meso, setMeso] = useState<MesoSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [daysPerWeek, setDaysPerWeek] = useState(3);

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setError('Silakan login dulu.'); return; }

        const [sessions, prof, review, metricsRes] = await Promise.all([
          fetchFinished(supabase, user.id, 200),
          loadLoads(supabase, user.id),
          fetchMesocycleReview(supabase, user.id),
          supabase.from('body_metrics').select('*').eq('user_id', user.id).order('date', { ascending: true }),
        ]);
        setFinished(sessions);
        setDaysPerWeek(prof.daysPerWeek);
        if (review) setMeso(summarizeMesocycle(review.sessions, prof.daysPerWeek, review.meso.length_weeks));

        const rows = (metricsRes.data ?? []) as BodyMetric[];
        const urls = await resolvePhotoUrls(rows.map((m) => m.photo_url));
        setMetrics(rows.map((m, i) => ({ ...m, photo_url: urls[i] })));
      } catch (e) {
        console.error(e);
        setError('Gagal memuat dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const weekCount = useMemo(() => finished.filter((s) => Date.parse(s.date) >= Date.now() - 7 * 864e5).length, [finished]);
  const week = useMemo(() => summarizeWeek(finished, new Date(), daysPerWeek), [finished, daysPerWeek]);
  const muscleSets = useMemo(() => muscleSetsInWindow(finished, new Date(), 7), [finished]);
  const photos = useMemo(() => metrics.filter((m) => m.photo_url).map((m) => ({ url: m.photo_url as string, date: m.date })), [metrics]);
  const latestWeight = [...metrics].reverse().find((m) => m.body_weight !== null)?.body_weight ?? '--';

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] pb-28 text-white">
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <h1 className="ml-2 text-xl font-black text-white">Dashboard</h1>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5">
        {error && <p className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
        {loading && <p className="text-sm text-zinc-500">Memuat data...</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className={card}>
            <Activity className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Current Bodyweight</p>
            <p className="mt-2 text-3xl font-black text-white">{latestWeight} <span className="text-lg text-zinc-500">kg</span></p>
          </div>
          <div className={card}>
            <Target className="mb-3 text-emerald-400" size={20} />
            <p className="text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Sesi 7 Hari Terakhir</p>
            <p className="mt-2 text-3xl font-black text-white">{weekCount} <span className="text-lg text-zinc-500">/ {daysPerWeek} target</span></p>
          </div>
        </div>

        <Section icon={<CalendarDays size={16} />} label="Ulasan Minggu Ini"><WeeklyReview week={week} /></Section>
        <Section icon={<TrendingUp size={16} />} label="Kekuatan (e1RM) & Prediksi"><E1rmChart sessions={finished} /></Section>
        <Section icon={<Radar size={16} />} label="Volume per Otot (7 hari)"><MuscleRadar sets={muscleSets} /></Section>
        {meso && <Section icon={<Layers size={16} />} label="Ulasan Mesocycle"><MesocycleReview summary={meso} /></Section>}

        <VolumeChart />

        <Section icon={<Scale size={16} />} label="Tren Tubuh"><BodyTrendChart metrics={metrics} /></Section>
        <Section icon={<History size={16} />} label="Transformation"><PhotoCompare photos={photos} /></Section>
      </div>
    </main>
  );
}
