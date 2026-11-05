import { nextLoadUp, snapDown, snapNearest } from './loads';
import {
  Decision, ExercisePlan, SessionLog, SetLog, TECHNIQUE_LADDER,
} from './types';

export const DELOAD_PCT = 0.15;
const DEFAULT_MAX_JUMP = 0.15;

const done = (s: SessionLog): SetLog[] => s.sets.filter((x) => x.completed && x.reps > 0);
const total = (s: SessionLog) => done(s).reduce((a, x) => a + x.reps, 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const avgRir = (s: SessionLog) => avg(done(s).flatMap((x) => (x.rir === null ? [] : [x.rir])));
const belowFloor = (s: SessionLog, plan: ExercisePlan) => {
  const sets = done(s);
  return sets.length > 0 && sets.reduce((a, x) => a + x.reps, 0) / sets.length < plan.repMin;
};

/**
 * history: sesi terbaru DULU, hanya untuk latihan yang sama.
 * loads: beban yang tersedia di inventory user (kosong untuk bodyweight/band).
 */
export function decideNext(history: SessionLog[], plan: ExercisePlan, loads: number[]): Decision {
  const hasLoads = (plan.equipment === 'dumbbell' || plan.equipment === 'barbell' || plan.equipment === 'band') && loads.length > 0;

  if (history.length === 0) {
    const w = hasLoads ? (snapDown(plan.startWeight ?? loads[0], loads) ?? loads[0]) : 0;
    return {
      action: 'start', reason: 'first_session', targetWeight: w, targetReps: plan.repMin,
      targetSets: plan.startSets ?? 3, technique: null, facts: {},
    };
  }

  const last = history[0];
  const sets = done(last);
  const base = {
    targetWeight: last.targetWeight, targetSets: last.targetSets, technique: last.technique,
  };

  if (sets.length < last.targetSets) {
    return {
      ...base, action: 'maintain', reason: 'incomplete_session', targetReps: last.targetReps,
      facts: { setsDone: sets.length, setsPlanned: last.targetSets },
    };
  }

  const reps = sets.map((s) => s.reps);
  const minReps = Math.min(...reps);
  const facts = { reps, minReps, repMin: plan.repMin, repMax: plan.repMax, weight: last.targetWeight, avgRir: avgRir(last) };

  // --- Deload helper ---
  const deload = (reason: 'plateau' | 'fatigue' | 'below_floor_repeated'): Decision => {
    // Pilih beban yang paling dekat dengan target -15%, tapi HARUS lebih ringan dari sebelumnya.
    const lighter = loads.filter((l) => l < last.targetWeight);
    const target = hasLoads ? snapNearest(last.targetWeight * (1 - DELOAD_PCT), lighter) : null;
    if (target !== null && target < last.targetWeight) {
      return { ...base, action: 'micro_deload', reason, targetWeight: target, targetReps: plan.repMin, technique: null, facts: { ...facts, newWeight: target } };
    }
    // Tidak ada beban lebih ringan (atau bodyweight): turunkan volume.
    return { ...base, action: 'micro_deload', reason, targetReps: plan.repMin, targetSets: Math.max(2, last.targetSets - 1), technique: null, facts };
  };

  // --- 1. Fatigue: 2 sesi berturut-turut RIR rata-rata 0 dan tidak membaik ---
  const h2 = history.slice(0, 2);
  if (h2.length === 2 && h2.every((s) => avgRir(s) !== null && (avgRir(s) as number) <= 0.5) && total(h2[0]) <= total(h2[1])) {
    return deload('fatigue');
  }

  // --- 2. Below floor ---
  if (belowFloor(last, plan)) {
    const prev = history[1];
    if (prev && belowFloor(prev, plan) && prev.targetWeight === last.targetWeight) return deload('below_floor_repeated');
    return { ...base, action: 'maintain', reason: 'below_floor_first_time', targetReps: plan.repMin, facts };
  }

  // --- 3. Top of range di SEMUA set -> naik ---
  const hitTop = reps.every((r) => r >= plan.repMax);
  if (hitTop) {
    const next = hasLoads ? nextLoadUp(last.targetWeight, loads) : null;
    const maxJump = plan.maxJumpPct ?? DEFAULT_MAX_JUMP;
    const jump = next !== null ? (next - last.targetWeight) / last.targetWeight : Infinity;
    const techIdx = last.technique ? TECHNIQUE_LADDER.indexOf(last.technique) : -1;
    const ladderLeft = techIdx + 1 < TECHNIQUE_LADDER.length;

    if (next !== null && (jump <= maxJump || !ladderLeft)) {
      return { ...base, action: 'increase_weight', reason: 'top_of_range_load_up', targetWeight: next, targetReps: plan.repMin, technique: null, facts: { ...facts, newWeight: next, jumpPct: Math.round(jump * 100) } };
    }
    if (ladderLeft) {
      return { ...base, action: 'add_technique', reason: 'top_of_range_technique', targetReps: plan.repMax, technique: TECHNIQUE_LADDER[techIdx + 1], facts: { ...facts, jumpPct: next === null ? null : Math.round(jump * 100) } };
    }
    return { ...base, action: 'advance_variation', reason: 'top_of_range_no_heavier_load', targetReps: plan.repMin, technique: null, facts };
  }

  // --- 4. Plateau: 3 sesi di beban sama, 2 sesi terbaru tidak melampaui yang tertua ---
  const h3 = history.slice(0, 3);
  if (h3.length === 3 && h3.every((s) => s.targetWeight === last.targetWeight) && Math.max(total(h3[0]), total(h3[1])) <= total(h3[2])) {
    return deload('plateau');
  }

  // --- 5. Maintain: kejar set terlemah ---
  return {
    ...base, action: 'maintain', reason: 'double_progression_not_met',
    targetReps: Math.min(plan.repMax, Math.max(plan.repMin, minReps + 1)), facts,
  };
}
