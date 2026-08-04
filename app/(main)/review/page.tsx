// @ts-nocheck
'use client';

import { useEffect, useRef } from 'react';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useChat } from '@ai-sdk/react';
import { Camera, Send, Activity, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ReviewPage() {
  const { currentSession } = useWorkoutStore();
  const router = useRouter();
  
  const { messages, input, handleInputChange, handleSubmit, append, isLoading } = useChat({
    api: '/api/chat',
    body: {
      // Kirim data workout terakhir sebagai konteks untuk AI
      workoutData: currentSession?.exercises.map(ex => ({
        name: ex.exerciseName,
        target: `${ex.targetSets}x${ex.targetReps} @${ex.targetWeight}kg`,
        actual: ex.realizedSets.map(s => `${s.actualReps}reps @${s.actualWeight}kg`).join(', ')
      }))
    }
  }) as any;

  const hasTriggeredAI = useRef(false);

  useEffect(() => {
    // Trigger AI otomatis saat halaman dibuka pertama kali
    if (!hasTriggeredAI.current && currentSession) {
      append({
        role: 'user',
        content: 'Evaluasi hasil workout saya hari ini!'
      });
      hasTriggeredAI.current = true;
    }
  }, [currentSession, append]);

  if (!currentSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] px-6 text-center text-white">
        <div className="rounded-[2rem] border border-zinc-800 bg-zinc-950/85 p-8 shadow-[0_30px_70px_rgba(0,0,0,0.24)]">
          <p className="text-lg font-semibold">Tidak ada data workout aktif.</p>
          <button onClick={() => router.push('/')} className="mt-5 rounded-2xl bg-white px-5 py-3 font-black text-black transition hover:opacity-90">Kembali ke Home</button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] text-white flex flex-col">
      <div className="border-b border-zinc-800 bg-zinc-950/90 p-5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-emerald-400/70">Review Session</p>
              <h2 className="mt-2 text-2xl font-black">Coach Feedback</h2>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-300">
              {currentSession.routineName}
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-zinc-800 bg-zinc-900/80 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.25em] text-zinc-400">
              <Activity className="text-emerald-400" size={16} /> Log Body Metrics
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Bodyweight (kg)</label>
                <input type="number" placeholder="e.g. 70" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Waist (cm)</label>
                <input type="number" placeholder="e.g. 80" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
              </div>
            </div>
            <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-950/80 px-4 py-3 font-semibold text-zinc-200 transition hover:bg-zinc-800">
              <Camera size={18} /> Upload Progress Photo
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 pb-36">
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          {messages.map((m: any) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] rounded-[1.5rem] p-4 text-sm leading-relaxed ${m.role === 'user' ? 'bg-white text-black rounded-br-none' : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-50 rounded-bl-none'}`}>
                <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.3em] opacity-70">
                  {m.role === 'user' ? 'You' : 'Coach'}
                </span>
                <p>{m.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="text-sm text-zinc-500 animate-pulse">Coach is typing...</div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-3">
          <form onSubmit={handleSubmit} className="relative">
            <input
              value={input}
              onChange={handleInputChange}
              placeholder="Tanya coach tentang form atau nutrisi..."
              className="w-full rounded-[1.25rem] border border-zinc-800 bg-zinc-900/90 py-4 pr-14 pl-4 text-sm text-white outline-none transition focus:border-emerald-500"
            />
            <button type="submit" disabled={isLoading || !input} className="absolute right-2 top-2 rounded-2xl bg-emerald-500 p-2 text-black transition disabled:opacity-50">
              <Send size={18} />
            </button>
          </form>

          <button onClick={() => router.push('/progress')} className="flex items-center justify-center gap-2 rounded-[1.25rem] bg-white px-4 py-4 text-lg font-black text-black transition hover:opacity-90">
            SAVE & VIEW PROGRESS <ArrowRight size={20} />
          </button>
        </div>
      </div>
    </main>
  );
}