'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { currentUser } from '@/lib/workout/clientData';
import { useRouter } from 'next/navigation';
import { Calendar, ArrowLeft, ChevronRight, Trophy } from 'lucide-react';

const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

useEffect(() => {
    async function fetchHistory() {
      const user = await currentUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data } = await supabase
        .from('workout_sessions')
        .select('id, date, routine_name, ai_score')
        .eq('user_id', user.id)
        .eq('is_finished', true)
        .order('date', { ascending: false })
        // 🟢 FIX CACHING: Abaikan cache lokal, paksa ambil dari server
        .setHeader('Cache-Control', 'no-cache'); 

      if (data) setSessions(data);
      setIsLoading(false);
    }
    fetchHistory();
  }, [router]); // Tambahkan router di dependency array
  
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_40%),_#020617] pb-32 text-white">
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <button onClick={() => router.push('/')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-zinc-800 bg-zinc-900 transition hover:bg-zinc-800">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-black text-white">Workout History</h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Your Journey</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl p-5">
        {isLoading ? (
          <div className="text-center text-zinc-500 animate-pulse mt-10">Loading history...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-zinc-500 mt-10">Belum ada riwayat workout.</div>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => {
              const dateObj = new Date(session.date);
              const day = dateObj.getDate().toString().padStart(2, '0');
              const month = dateObj.toLocaleString('en-US', { month: 'short' });
              
              return (
                <div 
                  key={session.id} 
                  onClick={() => router.push(`/review?id=${session.id}`)}
                  className="flex cursor-pointer items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 transition-all hover:bg-zinc-800 active:scale-95"
                >
                  {/* Calendar Icon */}
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-zinc-950 border border-zinc-800 shadow-inner">
                    <span className="text-[10px] font-bold uppercase text-emerald-500">{month}</span>
                    <span className="text-lg font-black text-white">{day}</span>
                  </div>
                  
                  {/* Details */}
                  <div className="flex-1">
                    <h3 className="text-base font-black text-white">{session.routine_name}</h3>
                    {session.ai_score ? (
                      <p className="mt-1 flex items-center gap-1 text-xs font-bold text-zinc-400">
                        <Trophy size={12} className="text-emerald-500" /> Score: {session.ai_score}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs font-semibold text-zinc-500">No AI Report yet</p>
                    )}
                  </div>

                  <ChevronRight className="text-zinc-600" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}