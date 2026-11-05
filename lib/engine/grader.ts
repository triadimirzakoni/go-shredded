// Rapor sesi deterministik. AI hanya menarasikan angka ini, tidak menentukannya.
import type { Action, SetLog } from './types';

export interface GradeExercise {
  name: string; targetReps: number; targetSets: number; sets: SetLog[]; nextAction?: Action;
}
export interface Grade {
  score: number;
  breakdown: { adherence: number; performance: number; stimulus: number; fatigue: number; progression: number };
  rirLogged: boolean;
  avgRir: number | null;
  recoveryHours: number;
}

const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));

export type SessionKind = 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower' | 'Full';

export function gradeSession(exs: GradeExercise[], sessionType: SessionKind): Grade {
  const planned = exs.reduce((a, e) => a + e.targetSets, 0);
  const done = exs.flatMap((e) => e.sets.filter((s) => s.completed && s.reps > 0).map((s) => ({ s, e })));
  const adherence = pct(done.length, planned);
  const performance = pct(done.filter(({ s, e }) => s.reps >= e.targetReps).length, done.length);

  const rirs = done.flatMap(({ s }) => (s.rir === null ? [] : [s.rir]));
  const rirLogged = rirs.length > 0;
  const avgRir = rirLogged ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;
  // Set efektif untuk hipertrofi: dekat gagal (RIR 0-3).
  const stimulus = rirLogged ? pct(rirs.filter((r) => r <= 3).length, rirs.length) : 60;
  const fatigue = avgRir === null ? 70 : avgRir < 0.5 ? 55 : avgRir <= 3 ? 100 : 70;

  const prog = exs.filter((e) => e.nextAction).map((e) =>
    e.nextAction === 'increase_weight' || e.nextAction === 'add_technique' || e.nextAction === 'advance_variation' ? 100
      : e.nextAction === 'maintain' ? 70 : 30);
  const progression = prog.length ? Math.round(prog.reduce((a, b) => a + b, 0) / prog.length) : 70;

  const score = Math.round(adherence * 0.3 + performance * 0.3 + stimulus * 0.2 + fatigue * 0.1 + progression * 0.1);
  const recoveryHours = (sessionType === 'Legs' || sessionType === 'Lower' || sessionType === 'Full' ? 72 : 48) + (avgRir !== null && avgRir < 0.5 ? 12 : 0);
  return { score, breakdown: { adherence, performance, stimulus, fatigue, progression }, rirLogged, avgRir, recoveryHours };
}
