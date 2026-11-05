'use client';
import type { Choice } from '@/lib/workout/rotation';

const LABEL: Record<string, string> = {
  chest: 'Dada', back: 'Punggung', front_delt: 'Bahu depan', side_delt: 'Bahu samping', rear_delt: 'Bahu belakang',
  biceps: 'Biceps', triceps: 'Triceps', quads: 'Paha depan', hamstrings: 'Paha belakang', glutes: 'Glutes',
};
const REASON: Record<string, string> = {
  first_session: 'Sesi pertamamu.',
  rotation: 'Sesuai urutan split-mu.',
  adaptive_skip: 'Jadwal digeser: otot untuk sesi berikutnya belum pulih, jadi hari ini ambil sesi yang paling siap.',
};

export default function RecoveryCard({ choice }: { choice: Choice }) {
  return (
    <div className="mt-6 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/50 p-5">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Recovery otot</p>
      <p className="mt-1 text-xs text-zinc-400">{REASON[choice.reason]}</p>
      <div className="mt-4 space-y-2">
        {Object.entries(choice.muscles).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([m, v]) => (
          <div key={m} className="flex items-center gap-3 text-xs">
            <span className="w-24 text-zinc-400">{LABEL[m] ?? m}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
              <div className={`h-full ${v >= 70 ? 'bg-emerald-500' : v >= 40 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${v}%` }} />
            </div>
            <span className="w-9 text-right font-bold tabular-nums text-white">{v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
