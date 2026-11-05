// "Why did my workout change?" versi deterministik (bekerja tanpa AI). Gemini hanya memoles.
import { formatLoad, LoadUnit } from './loads';
import { MUSCLE_LABEL } from './training';
import type { Decision } from './types';

const TECH: Record<string, string> = {
  slow_eccentric: 'turun 3 detik', pause: 'pause 1 detik di bawah', drop_set: 'drop-set di set terakhir',
};
export const techniqueLabel = (t: string | null) => (t ? TECH[t] ?? t : null);

function reasonText(d: Decision, name: string, unit: LoadUnit): string {
  const L = (w: number) => formatLoad(w, unit);
  const f = d.facts as Record<string, any>;
  const reps = Array.isArray(f.reps) ? (f.reps as number[]).join(', ') : '';
  switch (d.reason) {
    case 'first_session':
      return `Sesi pertama ${name}: mulai ${d.targetWeight > 0 ? L(d.targetWeight) : 'bodyweight'}, fokus form dulu.`;
    case 'incomplete_session':
      return `Set ${name} kemarin belum lengkap (${f.setsDone}/${f.setsPlanned}), jadi target ditahan.`;
    case 'double_progression_not_met':
      return `Tahan di ${L(d.targetWeight)}. Kemarin dapat ${reps} reps, belum semua set menyentuh ${f.repMax}. Kejar ${d.targetReps} reps di set terlemah.`;
    case 'top_of_range_load_up':
      return `Semua set menyentuh ${f.repMax} reps, naik ke ${L(d.targetWeight)} dan mulai lagi dari ${d.targetReps} reps.`;
    case 'top_of_range_technique':
      return `Semua set menyentuh ${f.repMax} reps, tapi lompatan beban berikutnya terlalu jauh${f.jumpPct ? ` (+${f.jumpPct}%)` : ''}. Beban tetap, tambah tantangan: ${techniqueLabel(d.technique)}.`;
    case 'top_of_range_no_heavier_load':
      return `Alatmu sudah mentok untuk ${name} (tidak ada beban/band yang lebih berat). Saatnya ganti ke variasi yang lebih sulit.`;
    case 'below_floor_first_time':
      return `Rata-rata reps kemarin di bawah ${f.repMin}. Satu hari buruk bukan masalah, beban ditahan dulu.`;
    case 'below_floor_repeated':
      return `Dua sesi berturut-turut di bawah ${f.repMin} reps. Beban diturunkan${f.newWeight ? ` ke ${L(Number(f.newWeight))}` : ' (volume dikurangi)'} agar progres bisa jalan lagi.`;
    case 'plateau':
      return `Tiga sesi di beban yang sama tanpa kemajuan. Micro-deload 15%${f.newWeight ? ` ke ${L(Number(f.newWeight))}` : ''} untuk reset, lalu naik lagi.`;
    case 'fatigue':
      return `Dua sesi berturut-turut selalu mentok (RIR 0) tanpa progres. Tanda kelelahan, beban/volume diturunkan sementara.`;
  }
}

export function explainDecision(d: Decision, name: string, unit: LoadUnit = 'kg'): string {
  const base = reasonText(d, name, unit);
  const v = d.facts.volumeAdjust;
  if (typeof v !== 'string') return base;
  const [kind, muscle] = v.split(':');
  const label = MUSCLE_LABEL[muscle] ?? muscle;
  return kind === 'add'
    ? `${base} +1 set: volume ${label} minggu ini masih di bawah minimum.`
    : `${base} -1 set: volume ${label} sudah tinggi tapi belum ada kemajuan, jadi tidak perlu ditambah.`;
}
