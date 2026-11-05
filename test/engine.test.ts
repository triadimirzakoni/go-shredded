declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { decideNext } from '../lib/engine/progression';
import { e1rm, restSeconds, phaseForWeek, weeklyMuscleVolume } from '../lib/engine/training';
import type { ExercisePlan, SessionLog } from '../lib/engine/types';

const plan: ExercisePlan = { equipment: 'dumbbell', repMin: 8, repMax: 12, isCompound: true, startWeight: 14 };
const loads = [5, 7.5, 10, 12.5, 14, 16, 20];
const S = (w: number, reps: number[], rir: (number | null)[] = [], tech: any = null, tReps = 8): SessionLog => ({
  date: 'd', targetWeight: w, targetReps: tReps, targetSets: reps.length, technique: tech,
  sets: reps.map((r, i) => ({ weight: w, reps: r, rir: rir[i] ?? null, completed: true })),
});

// 1. sesi pertama
assert.equal(decideNext([], plan, loads).targetWeight, 14);
// 2. belum capai batas atas -> tetap, kejar set terlemah
let d = decideNext([S(14, [10, 9, 8])], plan, loads);
assert.equal(d.action, 'maintain'); assert.equal(d.targetWeight, 14); assert.equal(d.targetReps, 9);
// 3. batas atas semua set -> 14 -> 16 (jump 14%, wajar), reps reset ke min
d = decideNext([S(14, [12, 12, 12])], plan, loads);
assert.equal(d.action, 'increase_weight'); assert.equal(d.targetWeight, 16); assert.equal(d.targetReps, 8);
// 4. equipment-aware: 10 -> 12.5 (25%) terlalu besar -> tempo dulu, bukan 11kg
d = decideNext([S(10, [12, 12, 12])], plan, loads);
assert.equal(d.action, 'add_technique'); assert.equal(d.targetWeight, 10); assert.equal(d.technique, 'slow_eccentric');
// 5. tangga teknik habis -> baru lompat ke 12.5
d = decideNext([S(10, [12, 12, 12], [], 'drop_set', 12)], plan, loads);
assert.equal(d.action, 'increase_weight'); assert.equal(d.targetWeight, 12.5);
// 6. satu sesi jelek tidak langsung deload; dua berturut-turut baru deload 15% (snap ke beban ada)
d = decideNext([S(14, [6, 6, 5])], plan, loads); assert.equal(d.action, 'maintain');
d = decideNext([S(14, [6, 6, 5]), S(14, [6, 6, 6])], plan, loads);
assert.equal(d.action, 'micro_deload'); assert.equal(d.targetWeight, 12.5);
// 7. plateau 3 sesi
d = decideNext([S(14, [9, 8, 8]), S(14, [9, 8, 8]), S(14, [9, 9, 8])], plan, loads);
assert.equal(d.action, 'micro_deload'); assert.equal(d.reason, 'plateau');
// 8. fatigue: RIR 0 dua sesi tanpa progres
d = decideNext([S(14, [9, 8, 8], [0, 0, 0]), S(14, [9, 9, 8], [0, 0, 0])], plan, loads);
assert.equal(d.reason, 'fatigue');
// 9. RIR null tidak dianggap 0 (bug versi lama)
d = decideNext([S(14, [9, 8, 8]), S(14, [8, 8, 8])], plan, loads); assert.notEqual(d.reason, 'fatigue');
// 10. bodyweight: tidak ada beban -> tangga teknik -> variasi lebih sulit
const bw: ExercisePlan = { equipment: 'bodyweight', repMin: 10, repMax: 15, isCompound: true };
d = decideNext([S(0, [15, 15, 15], [], 'drop_set', 15)], bw, []);
assert.equal(d.action, 'advance_variation');
// util
const e = e1rm(100, 5); assert.ok(e > 112 && e < 117); // rata-rata Epley (116.7) & Brzycki (112.5)
assert.equal(restSeconds(0, true), 150); assert.equal(restSeconds(3, false), 45);
assert.equal(phaseForWeek(5).phase, 'deload');
assert.deepEqual(weeklyMuscleVolume([{ exerciseId: 'bp' }, { exerciseId: 'bp' }], { bp: { chest: 1, triceps: 0.5 } }), { chest: 2, triceps: 1 });
console.log('✅ semua tes engine lolos');
