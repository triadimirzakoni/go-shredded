'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Dumbbell, Activity, Scale, ArrowRight } from 'lucide-react';

const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    experienceLevel: 'Beginner',
    bodyWeight: 70,
    maxDumbbell: 20
  });

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await supabase.from('user_profiles').upsert({
        id: DUMMY_USER_ID,
        experience_level: form.experienceLevel,
        body_weight: form.bodyWeight,
        max_dumbbell_weight: form.maxDumbbell
      });
      router.push('/');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_50%),_#020617] p-6 text-white flex flex-col justify-center">
      <div className="mx-auto w-full max-w-md space-y-8">
        <div>
          <p className="text-emerald-500 font-black tracking-widest uppercase text-xs">Setup AI Coach</p>
          <h1 className="text-3xl font-black mt-2 tracking-tight">Let's build your baseline.</h1>
          <p className="text-zinc-400 mt-2 text-sm leading-relaxed">AI akan menyesuaikan target beban awal dan volume latihan berdasarkan profilmu.</p>
        </div>

        <div className="space-y-6">
          {/* Experience Level */}
          <div className="space-y-3">
            <label className="text-xs font-black tracking-[0.2em] text-zinc-500 uppercase flex items-center gap-2"><Activity size={14}/> Experience Level</label>
            <div className="grid grid-cols-3 gap-2">
              {['Beginner', 'Intermediate', 'Advanced'].map(lvl => (
                <button 
                  key={lvl} onClick={() => setForm({...form, experienceLevel: lvl})}
                  className={`py-3 rounded-2xl text-xs font-bold transition-all ${form.experienceLevel === lvl ? 'bg-emerald-500 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Max Dumbbell Weight */}
          <div className="space-y-3">
            <label className="text-xs font-black tracking-[0.2em] text-zinc-500 uppercase flex items-center gap-2"><Dumbbell size={14}/> Max Dumbbell di Kosan (kg)</label>
            <div className="relative">
              <input 
                type="number" value={form.maxDumbbell} onChange={e => setForm({...form, maxDumbbell: Number(e.target.value)})}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white font-bold outline-none focus:border-emerald-500 transition-colors"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-bold">KG</span>
            </div>
            <p className="text-[10px] text-zinc-500">AI tidak akan menyuruhmu mengangkat lebih berat dari ini.</p>
          </div>

          {/* Body Weight */}
          <div className="space-y-3">
            <label className="text-xs font-black tracking-[0.2em] text-zinc-500 uppercase flex items-center gap-2"><Scale size={14}/> Bodyweight (kg)</label>
            <div className="relative">
              <input 
                type="number" value={form.bodyWeight} onChange={e => setForm({...form, bodyWeight: Number(e.target.value)})}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 text-white font-bold outline-none focus:border-emerald-500 transition-colors"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-bold">KG</span>
            </div>
          </div>
        </div>

        <button 
          onClick={handleSubmit} disabled={loading}
          className="w-full bg-white text-black font-black uppercase tracking-widest text-sm py-5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {loading ? 'SAVING...' : 'GENERATE MY PLAN'} <ArrowRight size={18}/>
        </button>
      </div>
    </main>
  );
}