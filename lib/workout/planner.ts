// Planner murni (tanpa I/O): template + riwayat + inventory + profil -> sesi berikutnya.
import { decideNext } from '../engine/progression';
import { snapDown } from '../engine/loads';
import { phaseForWeek, restSeconds } from '../engine/training';
import type { Decision, SessionLog } from '../engine/types';
import type { ExerciseTarget, Experience, Goal, Priority, Readiness, SessionType, WorkoutSession } from '../../types';
import type { HistoricalBest, VolumeSignal } from './analytics';
import { applyEquipment, applyInjuries, PainArea } from './substitutions';
import { FullVariant, SESSION_LABEL, TemplateExercise, templatesFor, toEngineEquipment } from './templates';

export type History = Record<string, SessionLog[]>; // exerciseId -> sesi terbaru dulu

export interface PlanInput {
  type: SessionType;
  variant?: FullVariant; // hanya untuk Full Body (split 2 hari)
  extra?: TemplateExercise[]; // ditambahkan di akhir sesi (kaki minimal pada split upper_focus)
  finisher?: TemplateExercise[]; // core/kegel: SETELAH pemangkasan durasi, jadi tidak pernah dibuang
  now: Date;
  localDate: string;
  history: History;
  loads: number[]; // beban dumbbell yang tersedia
  bandLevels?: number[]; // tingkat band yang dimiliki (1=light, 2=medium, 3=heavy)
  noBands?: boolean; // user tidak punya band: gerakan band diganti dumbbell
  experience?: Experience;
  goal?: Goal;
  priority?: Priority | null;
  sessionMinutes?: number;
  injuryAreas?: PainArea[];
  bests?: Record<string, HistoricalBest>;
  volumeSignals?: Record<string, VolumeSignal>;
  weekNo?: number;
  mesocycleLength?: number;
  mesocycleId?: string | null;
  newId: () => string;
}

const EXPERIENCE_MULT = { Beginner: 0.6, Intermediate: 1, Advanced: 1.2 } as const;
const MAX_SETS = 5;
const PRIORITY_MUSCLES: Record<Priority, string[]> = {
  chest: ['chest'], back: ['back'], shoulders: ['front_delt', 'side_delt', 'rear_delt'], arms: ['biceps', 'triceps'], legs: ['quads', 'hamstrings', 'glutes'],
};

/** Tujuan "strength": gerakan compound di rentang 5–8. Lainnya memakai rentang template. */
export function rangeFor(t: TemplateExercise, goal: Goal): { repMin: number; repMax: number } {
  return goal === 'strength' && t.isCompound ? { repMin: 5, repMax: 8 } : { repMin: t.repMin, repMax: t.repMax };
}

/** Estimasi durasi (menit): kerja ~40 dtk + istirahat berbasis RIR 2, ditambah 5 menit pemanasan. */
export const estimateMinutes = (items: { isCompound: boolean; sets: number }[]) =>
  Math.round((5 + items.reduce((a, i) => a + (i.sets * (restSeconds(2, i.isCompound) + 40)) / 60, 0)) * 10) / 10;

/** Potong agar muat durasi: isolasi dulu (min 2 set), lalu compound (min 2 set), lalu buang isolasi terakhir (sisakan >=3 latihan). */
export function fitToDuration<T extends { isCompound: boolean; sets: number }>(items: T[], minutes: number): T[] {
  let cur = items.map((i) => ({ ...i }));
  for (let guard = 0; guard < 100 && estimateMinutes(cur) > minutes; guard++) {
    const iso = cur.filter((i) => !i.isCompound && i.sets > 2).sort((a, b) => b.sets - a.sets)[0];
    if (iso) { iso.sets--; continue; }
    const comp = [...cur].reverse().find((i) => i.isCompound && i.sets > 2);
    if (comp) { comp.sets--; continue; }
    const lastIso = [...cur].reverse().find((i) => !i.isCompound);
    if (lastIso && cur.length > 3) { cur = cur.filter((i) => i !== lastIso); continue; }
    break;
  }
  return cur;
}

export function planSession(input: PlanInput): WorkoutSession {
  const goal = input.goal ?? 'build_muscle';
  const phase = phaseForWeek(input.weekNo ?? 1, input.mesocycleLength ?? 5);
  const prioMuscles = input.priority ? PRIORITY_MUSCLES[input.priority] : [];
  const base = templatesFor(input.type, input.variant);
  const extra = (input.extra ?? []).filter((e) => !base.some((b) => b.exerciseId === e.exerciseId));
  const templates = applyEquipment(applyInjuries([...base, ...extra], input.injuryAreas ?? []), { bands: !input.noBands });
  const hasExtra = templates.some((t) => extra.includes(t));

  const draftFor = (t: TemplateExercise) => {
    const hist = input.history[t.exerciseId] ?? [];
    const eq = toEngineEquipment(t.equipmentType);
    const { repMin, repMax } = rangeFor(t, goal);
    const plan = {
      equipment: eq, repMin, repMax, isCompound: t.isCompound, startSets: t.startSets,
      startWeight: Math.round(t.startWeight * EXPERIENCE_MULT[input.experience ?? 'Intermediate']),
    };
    const pool = eq === 'dumbbell' ? input.loads : eq === 'band' ? input.bandLevels ?? [] : [];
    const d = decideNext(hist, plan, pool);

    let weight = d.targetWeight;
    if (phase.phase === 'deload' && weight > 0 && pool.length) weight = snapDown(weight * phase.loadMult, pool) ?? weight;

    let sets = Math.round(d.targetSets * phase.volumeMult);
    const directs = Object.entries(t.muscles).filter(([, w]) => w >= 1).map(([m]) => m);
    if (directs.some((m) => prioMuscles.includes(m))) sets += 1; // prioritas otot

    // MEV/MAV: tambah set bila otot di bawah minimum, kurangi bila volume berlebih tanpa progres. Fase deload tidak ditambah.
    const sig = input.volumeSignals ?? {};
    const adds = directs.filter((m) => sig[m] === 'add'), trims = directs.filter((m) => sig[m] === 'trim');
    let volumeAdjust: string | null = null;
    if (adds.length && !trims.length && phase.phase !== 'deload') { sets += 1; volumeAdjust = `add:${adds[0]}`; }
    else if (trims.length && !adds.length) { sets -= 1; volumeAdjust = `trim:${trims[0]}`; }

    sets = Math.min(MAX_SETS, Math.max(2, sets));
    const decision = volumeAdjust ? { ...d, facts: { ...d.facts, volumeAdjust } } : d;
    return { t, d: decision as Decision | null, hist, weight, sets, repMin, repMax, isCompound: t.isCompound };
  };
  const drafts = templates.map(draftFor);

  const fitted = input.sessionMinutes ? fitToDuration(drafts, input.sessionMinutes) : drafts;

  // Finisher: target tetap untuk latihan `fixed` (kegel), engine biasa untuk sisanya (perut).
  const finisher = (input.finisher ?? []).filter((f) => !templates.some((t) => t.exerciseId === f.exerciseId)).map((t) => t.fixed
    ? { t, d: null, hist: input.history[t.exerciseId] ?? [], weight: 0, sets: t.startSets, repMin: t.repMin, repMax: t.repMax, isCompound: false }
    : { ...draftFor(t), sets: t.startSets });

  const exercises: ExerciseTarget[] = [...fitted, ...finisher].map(({ t, d, hist, weight, sets, repMin, repMax }) => {
    const ghostSrc = hist[0]?.sets ?? [];
    return {
      exerciseId: t.exerciseId, exerciseName: t.name, equipmentType: t.equipmentType,
      isCompound: t.isCompound, repMin, repMax,
      targetWeight: weight, targetReps: Math.min(Math.max(d?.targetReps ?? repMin, repMin), repMax), targetSets: sets,
      technique: d?.technique ?? null, decision: d, cue: t.cue, best: input.bests?.[t.exerciseId] ?? null,
      realizedSets: Array.from({ length: sets }, (_, i) => {
        const g = ghostSrc[i] ?? ghostSrc[ghostSrc.length - 1];
        return {
          id: input.newId(), setNumber: i + 1, actualWeight: 0, actualReps: 0, rir: null, isCompleted: false,
          ghost: g && g.completed ? { weight: g.weight, reps: g.reps, rir: g.rir } : null, prs: null,
        };
      }),
    };
  });

  return {
    id: input.newId(), date: input.now.toISOString(), localDate: input.localDate,
    routineName: `${SESSION_LABEL[input.type]}${input.type === 'Full' && input.variant ? ` ${input.variant}` : ''} Day${hasExtra ? ' + Kaki' : ''}`, sessionType: input.type, exercises, isFinished: false,
    mesocycleId: input.mesocycleId ?? null, weekNo: input.weekNo ?? 1,
  };
}

/** Sesi yang dimuat ulang dari DB kehilangan ghost & rekor (tidak disimpan). Pasang lagi dari riwayat. */
export function attachContext(s: WorkoutSession, history: History, bests: Record<string, HistoricalBest>): WorkoutSession {
  return {
    ...s,
    exercises: s.exercises.map((ex) => {
      const src = history[ex.exerciseId]?.[0]?.sets ?? [];
      return {
        ...ex, best: bests[ex.exerciseId] ?? null,
        realizedSets: ex.realizedSets.map((x, i) => {
          const g = src[i] ?? src[src.length - 1];
          return x.ghost || !g || !g.completed ? x : { ...x, ghost: { weight: g.weight, reps: g.reps, rir: g.rir } };
        }),
      };
    }),
  };
}

/** Readiness: tidur <6 jam, pegal >=8, atau stres >=8 -> potong 1 set per latihan (min 2). */
export function adjustForReadiness(s: WorkoutSession, r: Readiness): { session: WorkoutSession; note: string | null } {
  const lowSleep = r.sleepHours < 6;
  const sore = r.soreness >= 8;
  const stressed = r.stress >= 8;
  if (!lowSleep && !sore && !stressed) return { session: s, note: null };
  const reasons = [lowSleep && `tidur ${r.sleepHours} jam`, sore && `pegal ${r.soreness}/10`, stressed && `stres ${r.stress}/10`].filter(Boolean).join(', ');
  const exercises = s.exercises.map((ex) => {
    const keep = Math.max(2, ex.targetSets - 1);
    return { ...ex, targetSets: keep, realizedSets: ex.realizedSets.slice(0, keep) };
  });
  return { session: { ...s, exercises }, note: `Karena ${reasons}, target set dipotong 1 per latihan. Tetap intens, tapi jangan dipaksa.` };
}

/** Riwayat sesi -> log yang dibaca engine. */
export function exerciseToLog(ex: ExerciseTarget, date: string): SessionLog {
  return {
    date, targetWeight: ex.targetWeight, targetReps: ex.targetReps, targetSets: ex.targetSets,
    technique: ex.technique,
    sets: ex.realizedSets.map((s) => ({ weight: s.actualWeight, reps: s.actualReps, rir: s.rir, completed: s.isCompleted })),
  };
}

export function buildHistory(finished: WorkoutSession[], perExercise = 3): History {
  const h: History = {};
  const sorted = [...finished].sort((a, b) => b.date.localeCompare(a.date));
  for (const s of sorted) for (const ex of s.exercises) {
    const arr = (h[ex.exerciseId] ??= []);
    if (arr.length < perExercise) arr.push(exerciseToLog(ex, s.date));
  }
  return h;
}

/** Full Body bergantian A/B berdasarkan sesi Full terakhir yang selesai (berbasis nama rutin, aman untuk data lama). */
export function nextFullVariant(finished: WorkoutSession[]): FullVariant {
  const last = [...finished].filter((s) => s.sessionType === 'Full').sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!last) return 'A';
  return / B Day$/.test(last.routineName) ? 'A' : 'B';
}
