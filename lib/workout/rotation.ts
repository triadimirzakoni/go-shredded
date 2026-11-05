// Muscle Recovery Matrix + Adaptive Skip.
import type { SessionType, WorkoutSession } from '../../types';
import { EXERCISE_MUSCLES, TEMPLATES, nextInSplit, splitFor } from './templates';

export const RECOVERY_HOURS: Record<string, number> = {
  chest: 48, back: 48, front_delt: 48, side_delt: 36, rear_delt: 36,
  biceps: 36, triceps: 36, quads: 72, hamstrings: 72, glutes: 72,
};

/** Waktu terakhir tiap otot dilatih (dihitung dari sesi selesai). Indirect (<1) dihitung setengah. */
export function lastTrainedByMuscle(finished: WorkoutSession[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of finished) for (const ex of s.exercises) {
    if (!ex.realizedSets.some((x) => x.isCompleted)) continue;
    for (const [m, w] of Object.entries(EXERCISE_MUSCLES[ex.exerciseId] ?? {})) {
      if (w < 1) continue;
      if (!out[m] || s.date > out[m]) out[m] = s.date;
    }
  }
  return out;
}

export function muscleRecovery(last: Record<string, string>, now: Date): Record<string, number> {
  const r: Record<string, number> = {};
  for (const m of Object.keys(RECOVERY_HOURS)) {
    const t = last[m];
    r[m] = t ? Math.min(100, Math.round(((now.getTime() - new Date(t).getTime()) / 3.6e6 / RECOVERY_HOURS[m]) * 100)) : 100;
  }
  return r;
}

export function sessionRecovery(type: SessionType, rec: Record<string, number>): number {
  const direct = new Set<string>();
  for (const e of TEMPLATES[type]) for (const [m, w] of Object.entries(e.muscles)) if (w >= 1) direct.add(m);
  const vals = [...direct].map((m) => rec[m] ?? 100);
  return Math.round(vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length));
}

export type ChoiceReason = 'first_session' | 'rotation' | 'adaptive_skip';
export interface Choice { type: SessionType; reason: ChoiceReason; recovery: Partial<Record<SessionType, number>>; muscles: Record<string, number> }

const READY = 70;

export function pickSessionType(finished: WorkoutSession[], now: Date, daysPerWeek = 3): Choice {
  const split = splitFor(daysPerWeek);
  const distinct = [...new Set(split)];
  const muscles = muscleRecovery(lastTrainedByMuscle(finished), now);
  const recovery = Object.fromEntries(distinct.map((t) => [t, sessionRecovery(t, muscles)])) as Partial<Record<SessionType, number>>;
  const rec = (t: SessionType) => recovery[t] ?? 0;
  const last = [...finished].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!last) return { type: split[0], reason: 'first_session', recovery, muscles };

  // Split berubah (sesi terakhir bukan bagian siklus baru): pilih sesi yang paling pulih, urutan siklus sebagai tie-break.
  const following = nextInSplit(last.sessionType, split);
  if (!following) {
    const best = distinct.reduce((a, b) => (rec(b) > rec(a) ? b : a));
    return { type: best, reason: 'rotation', recovery, muscles };
  }
  const next = following;
  const start = distinct.indexOf(next);
  const ordered = [...distinct.slice(start), ...distinct.slice(0, start)];
  if (rec(next) >= READY) return { type: next, reason: 'rotation', recovery, muscles };

  // Jadwal berikutnya belum pulih -> pilih sesi yang paling pulih (urutan siklus sebagai tie-break).
  const best = ordered.reduce((a, b) => (rec(b) > rec(a) ? b : a));
  return rec(best) >= READY
    ? { type: best, reason: 'adaptive_skip', recovery, muscles }
    : { type: next, reason: 'rotation', recovery, muscles };
}
