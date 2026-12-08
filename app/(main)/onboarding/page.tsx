'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { currentUser } from '@/lib/workout/clientData';
import { invalidate } from '@/lib/cache';
import { Dumbbell, Activity, Scale, ArrowRight, Plus, Target, Clock } from 'lucide-react';
import type { Goal, Priority } from '@/types';
import DayPicker from '@/components/schedule/DayPicker';
import SplitStylePicker from '@/components/schedule/SplitStylePicker';
import type { SplitStyle } from '@/lib/workout/templates';
import { MAX_DAYS, MIN_DAYS, defaultTrainingDays } from '@/lib/workout/schedule';

const GOALS: { value: Goal; label: string }[] = [
  { value: 'build_muscle', label: 'Bangun otot' }, { value: 'recomp', label: 'Recomp' }, { value: 'strength', label: 'Kekuatan' },
];
const PRIORITIES: { value: Priority | null; label: string }[] = [
  { value: null, label: 'Seimbang' }, { value: 'chest', label: 'Dada' }, { value: 'back', label: 'Punggung' },
  { value: 'shoulders', label: 'Bahu' }, { value: 'arms', label: 'Lengan' }, { value: 'legs', label: 'Kaki' },
];
const MINUTES = [30, 45, 60, 75, 90];

const COMMON_DUMBBELLS = [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40];

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [experience, setExperience] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [bodyWeight, setBodyWeight] = useState(70);
  const [goal, setGoal] = useState<Goal>('build_muscle');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [trainingDays, setTrainingDays] = useState<number[]>(defaultTrainingDays(3));
  const daysPerWeek = trainingDays.length;
  const [splitStyle, setSplitStyle] = useState<SplitStyle>('standard');
  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [dumbbells, setDumbbells] = useState<number[]>([5, 10, 15, 20]);
  const [custom, setCustom] = useState('');
  const [hasPullupBar, setHasPullupBar] = useState(false);
  const [bands, setBands] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const user = await currentUser();
      if (!user) router.push('/login');
    })();
  }, [router]);

  const toggleDb = (w: number) => setDumbbells((d) => (d.includes(w) ? d.filter((x) => x !== w) : [...d, w].sort((a, b) => a - b)));
  const addCustom = () => {
    const n = Number(custom);
    if (n > 0 && n <= 100 && !dumbbells.includes(n)) setDumbbells([...dumbbells, n].sort((a, b) => a - b));
    setCustom('');
  };
  const toggleBand = (b: string) => setBands((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b]));
  const chips = [...new Set([...COMMON_DUMBBELLS, ...dumbbells])].sort((a, b) => a - b);

  const handleSubmit = async () => {
    setError(null);
    if (dumbbells.length === 0) { setError('Pilih minimal satu dumbbell.'); return; }
    if (daysPerWeek < MIN_DAYS || daysPerWeek > MAX_DAYS) { setError(`Pilih ${MIN_DAYS}–${MAX_DAYS} hari latihan.`); return; }
    setLoading(true);
    try {
      const user = await currentUser();
      if (!user) { router.push('/login'); return; }

      const profile = {
        id: user.id, experience_level: experience, body_weight: bodyWeight, max_dumbbell_weight: Math.max(...dumbbells),
        goal, priority_muscle: priority, days_per_week: daysPerWeek, session_minutes: sessionMinutes,
      };
      let { error: pErr } = await supabase.from('user_profiles').upsert({ ...profile, training_days: trainingDays, split_style: splitStyle });
      if (/training_days|split_style/.test(pErr?.message ?? '')) {
        // 005 belum dijalankan: simpan tanpa hari spesifik (app memakai hari bawaan dari jumlah hari).
        console.warn('Jalankan supabase/005_schedule.sql agar hari latihan tersimpan.');
        ({ error: pErr } = await supabase.from('user_profiles').upsert(profile));
      }
      if (pErr) throw pErr;

      await supabase.from('equipment_inventory').delete().eq('user_id', user.id);
      const rows = [
        ...dumbbells.map((w) => ({ user_id: user.id, kind: 'dumbbell', weight_kg: w, label: null })),
        ...bands.map((b) => ({ user_id: user.id, kind: 'band', weight_kg: null, label: b })),
        ...(hasPullupBar ? [{ user_id: user.id, kind: 'pullup_bar', weight_kg: null, label: null }] : []),
      ];
      const { error: iErr } = await supabase.from('equipment_inventory').insert(rows);
      if (iErr) throw iErr;
      invalidate(); // profil & jadwal baru
      router.push('/');
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? 'Gagal menyimpan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const chip = (active: boolean) =>
    `rounded-2xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${active ? 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800'}`;
  const label = 'flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-zinc-500';

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_50%),_#020617] p-6 text-white">
      <div className="mx-auto w-full max-w-md space-y-8 py-8">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-emerald-500">Setup Coach</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Alat apa yang kamu punya?</h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">Engine hanya akan menyuruhmu memakai beban yang benar-benar ada, tidak akan menyuruh 11kg kalau yang ada cuma 10 dan 12.5.</p>
        </div>

        <div className="space-y-3">
          <label className={label}><Activity size={14} /> Pengalaman</label>
          <div className="grid grid-cols-3 gap-2">
            {(['Beginner', 'Intermediate', 'Advanced'] as const).map((l) => (
              <button key={l} data-testid={`exp-${l.toLowerCase()}`} onClick={() => setExperience(l)} className={chip(experience === l)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <label className={label}><Target size={14} /> Tujuan</label>
          <div className="grid grid-cols-3 gap-2">
            {GOALS.map((g) => <button key={g.value} data-testid={`goal-${g.value}`} onClick={() => setGoal(g.value)} className={chip(goal === g.value)}>{g.label}</button>)}
          </div>
          <p className="text-xs text-zinc-500">Kekuatan memakai rentang reps 5–8 untuk gerakan compound. Bangun otot dan Recomp memakai rentang 8–12.</p>
          <label className={label}>Otot prioritas</label>
          <div className="flex flex-wrap gap-2">
            {PRIORITIES.map((p) => <button key={p.label} data-testid={`priority-${p.value ?? 'none'}`} onClick={() => setPriority(p.value)} className={chip(priority === p.value)}>{p.label}</button>)}
          </div>
        </div>

        <div className="space-y-3">
          <label className={label}><Clock size={14} /> Jadwal</label>
          <p className="text-xs text-zinc-500">Hari apa saja kamu latihan? Di hari lain app bilang "istirahat", bukan menagih latihan.</p>
          <DayPicker value={trainingDays} onChange={setTrainingDays} />
          <p className="text-xs text-zinc-500">Gaya program</p>
          <div data-testid="onboarding-split">
            <SplitStylePicker value={splitStyle} onChange={setSplitStyle} days={daysPerWeek >= MIN_DAYS ? daysPerWeek : 0} />
            {daysPerWeek < MIN_DAYS && <p className="text-xs font-bold text-amber-400">Pilih minimal {MIN_DAYS} hari</p>}
          </div>
          <p className="text-xs text-zinc-500">Durasi maksimal per sesi (menit): set akan dipangkas bila program melebihi waktu ini.</p>
          <div className="flex flex-wrap gap-2">
            {MINUTES.map((m) => <button key={m} data-testid={`minutes-${m}`} onClick={() => setSessionMinutes(m)} className={chip(sessionMinutes === m)}>{m}</button>)}
          </div>
        </div>

        <div className="space-y-3">
          <label className={label}><Dumbbell size={14} /> Dumbbell tersedia (kg)</label>
          <div className="flex flex-wrap gap-2">
            {chips.map((w) => <button key={w} data-testid={`dumbbell-${w}`} aria-pressed={dumbbells.includes(w)} onClick={() => toggleDb(w)} className={chip(dumbbells.includes(w))}>{w}</button>)}
          </div>
          <div className="flex gap-2">
            <input type="number" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Beban lain, mis. 3"
              className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500" />
            <button onClick={addCustom} aria-label="Tambah beban" className="rounded-2xl bg-zinc-800 px-4 hover:bg-zinc-700"><Plus size={18} /></button>
          </div>
        </div>

        <div className="space-y-3">
          <label className={label}>Alat lain</label>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setHasPullupBar(!hasPullupBar)} className={chip(hasPullupBar)}>Pull-up bar</button>
            {['light', 'medium', 'heavy'].map((b) => <button key={b} onClick={() => toggleBand(b)} className={chip(bands.includes(b))}>Band {b}</button>)}
          </div>
        </div>

        <div className="space-y-3">
          <label className={label}><Scale size={14} /> Berat badan (kg)</label>
          <input type="number" inputMode="decimal" value={bodyWeight} onChange={(e) => setBodyWeight(Number(e.target.value))}
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-4 font-bold outline-none transition-colors focus:border-emerald-500" />
        </div>

        {error && <p className="text-sm font-semibold text-red-400">{error}</p>}

        <button data-testid="onboarding-submit" onClick={handleSubmit} disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-5 text-sm font-black uppercase tracking-widest text-black transition-transform active:scale-95 disabled:opacity-60">
          {loading ? 'MENYIMPAN...' : 'BUAT PROGRAMKU'} <ArrowRight size={18} />
        </button>
      </div>
    </main>
  );
}
