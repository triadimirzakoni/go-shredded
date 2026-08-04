// @ts-nocheck
// ==========================================
// src/app/(main)/review/page.tsx
// ==========================================
'use client';

import { useEffect, useRef } from 'react';
// ... sisa kode di bawahnya biarkan saja// ==========================================
// src/app/(main)/review/page.tsx
// ==========================================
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
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <p>Tidak ada data workout aktif.</p>
        <button onClick={() => router.push('/')} className="mt-4 p-3 bg-zinc-800 rounded-lg">Kembali ke Home</button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col">
      
      {/* 1. SECTION: BODY METRICS (Opsional) */}
      <div className="p-4 border-b border-zinc-800 bg-zinc-950">
        <h2 className="text-lg font-black uppercase tracking-wider mb-4 flex items-center gap-2">
          <Activity className="text-green-500" /> Log Body Metrics
        </h2>
        
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="text-xs text-zinc-500 font-bold">Bodyweight (kg)</label>
            <input 
              type="number" 
              placeholder="e.g. 70" 
              className="w-full mt-1 p-3 bg-zinc-900 border border-zinc-700 rounded-xl text-white outline-none focus:border-green-500"
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-zinc-500 font-bold">Waist (cm)</label>
            <input 
              type="number" 
              placeholder="e.g. 80" 
              className="w-full mt-1 p-3 bg-zinc-900 border border-zinc-700 rounded-xl text-white outline-none focus:border-green-500"
            />
          </div>
        </div>

        <button className="w-full mt-4 flex items-center justify-center gap-2 p-3 bg-zinc-800 text-zinc-300 rounded-xl font-bold active:scale-95 transition-all">
          <Camera size={18} /> Upload Progress Photo
        </button>
      </div>

      {/* 2. SECTION: AI COACH REVIEW */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32">
        <h2 className="text-xs text-zinc-500 font-black uppercase tracking-wider text-center mb-6">
          AI Coach Feedback
        </h2>

        {messages.map((m: any) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl ${
              m.role === 'user' 
                ? 'bg-zinc-800 text-white rounded-br-none' 
                : 'bg-green-500/10 border border-green-500/30 text-green-50 rounded-bl-none'
            }`}>
              {/* Render User / AI Label */}
              <span className="text-[10px] uppercase font-bold opacity-50 block mb-1">
                {m.role === 'user' ? 'You' : 'Coach'}
              </span>
              <p className="text-sm leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="text-zinc-500 text-sm animate-pulse">Coach is typing...</div>
        )}
      </div>

      {/* 3. SECTION: AI CHAT INPUT & DONE BUTTON */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-gradient-to-t from-black via-black to-transparent">
        <form onSubmit={handleSubmit} className="flex gap-2 relative">
          <input
            value={input}
            onChange={handleInputChange}
            placeholder="Tanya coach tentang form/nutrisi..."
            className="flex-1 p-4 pr-12 bg-zinc-900 border border-zinc-800 rounded-2xl text-sm focus:outline-none focus:border-green-500"
          />
          <button 
            type="submit" 
            disabled={isLoading || !input}
            className="absolute right-2 top-2 p-2 bg-green-500 text-black rounded-xl disabled:opacity-50 disabled:bg-zinc-700"
          >
            <Send size={18} />
          </button>
        </form>

        <button 
          onClick={() => router.push('/progress')}
          className="w-full mt-3 flex items-center justify-center gap-2 p-4 bg-white text-black font-black text-lg rounded-2xl active:scale-95 transition-all"
        >
          SAVE & VIEW PROGRESS <ArrowRight size={20} />
        </button>
      </div>

    </main>
  );
}