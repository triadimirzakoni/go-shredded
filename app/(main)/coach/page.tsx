'use client';
import { useMemo, useState } from 'react';
import { Send, ShieldAlert } from 'lucide-react';
import { useCoachChat } from '@/hooks/useAiChat';
import { supabase } from '@/lib/supabase';
import { currentUser } from '@/lib/workout/clientData';
import { addInjury, rebuildTodayIfUntouched } from '@/lib/workout/repository';
import { AREA_LABEL } from '@/lib/workout/substitutions';
import { useWorkoutStore } from '@/store/useWorkoutStore';

const QUICK = ['Bahu kanan gw sakit pas press', 'Lutut nyeri pas goblet squat', 'Tidur gw cuma 5 jam, latihan tetap?', 'Kenapa beban gw ditahan?'];

export default function CoachPage() {
  const session = useWorkoutStore((s) => s.currentSession);
  const startSession = useWorkoutStore((s) => s.startSession);
  const [input, setInput] = useState('');
  const [applying, setApplying] = useState<string | null>(null);

  const workoutData = useMemo(() => session ? {
    routine: session.routineName,
    exercises: session.exercises.map((e) => ({ name: e.exerciseName, weight: e.targetWeight, reps: e.targetReps, sets: e.targetSets })),
  } : undefined, [session]);
  const { messages, isLoading, send, setProposalStatus, say } = useCoachChat({ workoutData });

  const submit = async (text: string) => { setInput(''); await send(text); };

  const apply = async (msgId: string) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg?.proposal) return;
    const p = msg.proposal;
    setApplying(msgId);
    try {
      const user = await currentUser();
      if (!user) throw new Error('Sesi login habis.');
      const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content;
      await addInjury(supabase, user.id, p.area, p.severity, p.days, lastUser);
      const { rebuilt, session: next } = await rebuildTodayIfUntouched(supabase, user.id);
      if (rebuilt) startSession(next);
      setProposalStatus(msgId, 'applied');
      say(rebuilt
        ? `Beres. Sesi hari ini sudah gw susun ulang, gerakan untuk ${AREA_LABEL[p.area]} dihindari selama ${p.days} hari.`
        : `Oke, dicatat selama ${p.days} hari. Sesi hari ini sudah jalan, jadi perubahan berlaku mulai sesi berikutnya.`);
    } catch (e) {
      say(`Gagal menerapkan: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setApplying(null);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.14),_transparent_35%),_#020617] pb-44 text-white">
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 p-4 backdrop-blur-xl">
        <h1 className="ml-2 text-xl font-black">Coach Titan</h1>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 p-5">
        {messages.length === 0 && (
          <div className="mt-6 text-center">
            <p className="text-sm text-zinc-400">Ceritain kondisimu: nyeri, capek, atau tanya kenapa program berubah. Kalau ada nyeri, gw bisa ganti gerakan pemicunya.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {QUICK.map((q) => (
                <button key={q} onClick={() => submit(q)} className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 transition-all active:scale-95">{q}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`max-w-[88%] ${m.role === 'user' ? 'self-end' : 'self-start'}`}>
            <div className={`whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-emerald-500 text-black' : 'border border-zinc-800 bg-zinc-900 text-zinc-200'}`}>{m.content}</div>

            {m.proposal && m.proposalStatus === 'pending' && (
              <div className="mt-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-amber-400"><ShieldAlert size={14} /> Usulan perubahan program ({m.proposal.days} hari)</p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                  {m.proposal.replacements.map((r) => (
                    <li key={r.from}>{r.from} → <span className="font-bold text-white">{r.to ?? 'dihilangkan dulu'}</span></li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <button disabled={applying === m.id} onClick={() => apply(m.id)} className="flex-1 rounded-xl bg-amber-400 py-2.5 text-xs font-black uppercase tracking-widest text-black transition-all active:scale-95 disabled:opacity-60">{applying === m.id ? 'Menerapkan...' : 'Terapkan'}</button>
                  <button onClick={() => setProposalStatus(m.id, 'dismissed')} className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-400">Tidak</button>
                </div>
              </div>
            )}
            {m.proposal && m.proposalStatus === 'applied' && <p className="mt-1 text-[11px] font-bold text-emerald-400">✓ Diterapkan</p>}
          </div>
        ))}
        {isLoading && <p className="animate-pulse text-xs text-zinc-500">Coach lagi mikir...</p>}
      </div>

      <div className="fixed inset-x-0 bottom-[76px] z-30 border-t border-zinc-800 bg-zinc-950/95 p-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e: any) => { if (e.key === 'Enter') submit(input); }}
            placeholder="Tulis ke Coach..." maxLength={500} aria-label="Pesan untuk Coach"
            className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm outline-none focus:border-emerald-500" />
          <button onClick={() => submit(input)} disabled={isLoading || !input.trim()} aria-label="Kirim"
            className="rounded-2xl bg-emerald-500 px-4 text-black transition-all active:scale-95 disabled:opacity-50"><Send size={18} /></button>
        </div>
      </div>
    </main>
  );
}
