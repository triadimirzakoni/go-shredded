declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { decideNext } from '../lib/engine/progression';
import { explainDecision } from '../lib/engine/explain';
import { BAND_NAME, bandLevelsFrom, formatLoad } from '../lib/engine/loads';
import { planSession, buildHistory } from '../lib/workout/planner';
import { buildReportInput } from '../lib/workout/report';
import { e1rmSeries, trackedExercises, summarizeWeek } from '../lib/workout/analytics';
import type { ExercisePlan, SessionLog } from '../lib/engine/types';
import type { WorkoutSession } from '../types';

let n = 0;
const newId = () => `b-${++n}`;
const D = 864e5;
const BAND_EX = 'a4444444-4444-4444-4444-444444444444'; // Band Tricep Extension (12-20)

// ---- util ----
assert.deepEqual(bandLevelsFrom(['heavy', 'LIGHT', 'light', null, 'bogus', undefined]), [1, 3]);
assert.deepEqual(bandLevelsFrom([]), []);
assert.equal(formatLoad(2, 'band'), 'Band medium'); assert.equal(formatLoad(0, 'band'), 'Band');
assert.equal(formatLoad(14, 'kg'), '14kg'); assert.equal(formatLoad(0, 'kg'), 'BW');
assert.equal(BAND_NAME[3], 'heavy');

// ---- engine ----
const plan: ExercisePlan = { equipment: 'band', repMin: 12, repMax: 20, isCompound: false };
const S = (w: number, reps: number[], tech: any = null): SessionLog => ({
  date: 'd', targetWeight: w, targetReps: 12, targetSets: reps.length, technique: tech,
  sets: reps.map((r) => ({ weight: w, reps: r, rir: 2, completed: true })),
});
// sesi pertama: band paling ringan yang dimiliki
assert.equal(decideNext([], plan, [2, 3]).targetWeight, 2, 'mulai dari level terendah yang ada');
// tanpa band sama sekali: tetap jalan seperti sebelumnya (bodyweight/0)
assert.equal(decideNext([], plan, []).targetWeight, 0);
// top of range di light, punya medium: lompatan 1 -> 2 (100%) terlalu besar -> tangga teknik DULU
let d = decideNext([S(1, [20, 20, 20])], plan, [1, 2, 3]);
assert.equal(d.action, 'add_technique'); assert.equal(d.targetWeight, 1); assert.equal(d.technique, 'slow_eccentric');
d = decideNext([S(1, [20, 20, 20], 'slow_eccentric')], plan, [1, 2, 3]); assert.equal(d.technique, 'pause');
// tangga habis -> baru naik ke band berikutnya, reps kembali ke repMin
d = decideNext([S(1, [20, 20, 20], 'drop_set')], plan, [1, 2, 3]);
assert.equal(d.action, 'increase_weight'); assert.equal(d.targetWeight, 2); assert.equal(d.targetReps, 12);
// band terberat sudah dipakai -> ganti variasi
d = decideNext([S(3, [20, 20, 20], 'drop_set')], plan, [1, 2, 3]);
assert.equal(d.action, 'advance_variation');
// hanya punya 1 band -> tangga teknik lalu variasi, tidak pernah "naik" ke band yang tidak ada
assert.equal(decideNext([S(1, [20, 20, 20], 'drop_set')], plan, [1]).action, 'advance_variation');
// loncat level yang dimiliki saja: punya light+heavy, tidak boleh menyuruh medium
d = decideNext([S(1, [20, 20, 20], 'drop_set')], plan, [1, 3]); assert.equal(d.targetWeight, 3);
// plateau di band -> deload ke level lebih rendah yang ADA
const plat = [S(3, [14, 13, 13]), S(3, [14, 13, 13]), S(3, [14, 14, 13])];
d = decideNext(plat, plan, [1, 2, 3]);
assert.equal(d.action, 'micro_deload'); assert.ok(d.targetWeight < 3 && [1, 2].includes(d.targetWeight));
// penjelasan memakai satuan band, bukan kg
const up = decideNext([S(1, [20, 20, 20], 'drop_set')], plan, [1, 2, 3]);
const txt = explainDecision(up, 'Band Tricep Extension', 'band');
assert.ok(txt.includes('Band medium') && !txt.includes('kg'), txt);
assert.ok(explainDecision(plat.length ? decideNext(plat, plan, [1, 2, 3]) : up, 'X', 'band').includes('Band'));
assert.ok(explainDecision(decideNext([S(14, [20, 20, 20], 'drop_set')], { ...plan, equipment: 'dumbbell' }, [10, 14, 16]), 'X').includes('kg'), 'default tetap kg');

// ---- planner ----
const p = (extra: any = {}, hist: WorkoutSession[] = []) =>
  planSession({ type: 'Push', now: new Date(), localDate: '2026-01-01', history: buildHistory(hist), loads: [5, 10, 14, 16], newId, ...extra });
const tri = (s: WorkoutSession) => s.exercises.find((e) => e.exerciseId === BAND_EX)!;
assert.equal(tri(p({ bandLevels: [2, 3] })).targetWeight, 2);
assert.equal(tri(p({ bandLevels: [] })).targetWeight, 0);
assert.equal(tri(p()).targetWeight, 0, 'tanpa info band = perilaku lama');
// dumbbell tidak terpengaruh level band & sebaliknya
assert.ok([5, 10, 14, 16].includes(p({ bandLevels: [1] }).exercises[0].targetWeight));
// riwayat band -> progres memakai level
const finishedBand = (weight: number, reps: number, tech: any = null): WorkoutSession => {
  const s = p({ bandLevels: [1, 2, 3] });
  const t = tri(s);
  return { ...s, isFinished: true, date: new Date(Date.now() - 3 * D).toISOString(),
    exercises: [{ ...t, targetWeight: weight, technique: tech, realizedSets: t.realizedSets.map((x) => ({ ...x, actualWeight: weight, actualReps: reps, rir: 2, isCompleted: true })) }] };
};
const next = tri(p({ bandLevels: [1, 2, 3] }, [finishedBand(1, 20, 'drop_set')]));
assert.equal(next.targetWeight, 2); assert.equal(next.targetReps, 12);
// deload minggu 5: band turun satu level yang ada (bukan dikali ke pool dumbbell)
const deload = tri(p({ bandLevels: [1, 2, 3], weekNo: 5 }, [finishedBand(3, 14)]));
assert.ok(deload.targetWeight <= 3 && [1, 2, 3].includes(deload.targetWeight), `deload band: ${deload.targetWeight}`);

// ---- analytics: level band BUKAN kg ----
const bandSessions = [finishedBand(1, 15), { ...finishedBand(2, 15), date: new Date(Date.now() - 1 * D).toISOString() }];
assert.deepEqual(e1rmSeries(bandSessions, BAND_EX), [], 'tidak ada e1RM untuk band');
assert.deepEqual(trackedExercises(bandSessions), []);
const wk = summarizeWeek(bandSessions, new Date(), 3);
assert.equal(wk.tonnage, 0, 'band tidak dihitung sebagai tonase'); assert.ok(wk.sets > 0, 'tetap dihitung sebagai set');

// ---- report: band memakai pool level ----
const rep = buildReportInput(finishedBand(1, 20, 'drop_set'), [finishedBand(1, 20, 'drop_set')], [10], [1, 2, 3]);
const ex = rep.exercises.find((e) => e.name === 'Band Tricep Extension')!;
assert.equal(ex.action, 'increase_weight');
assert.ok(ex.why.includes('Band medium'), ex.why);
console.log('✅ semua tes band lolos');
