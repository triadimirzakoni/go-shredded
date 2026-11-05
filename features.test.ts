declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { planSession, fitToDuration, estimateMinutes, attachContext, buildHistory } from '../lib/workout/planner';
import { e1rmSeries, predictE1rm, setPRs, bestsFromSessions, summarizeMesocycle, mesoNarrative, muscleSetsInWindow, volumeStatus, trackedExercises } from '../lib/workout/analytics';
import { applyInjuries, buildProposal } from '../lib/workout/substitutions';
import { TEMPLATES, EXERCISE_NAMES, ALTERNATES } from '../lib/workout/templates';
import { memoryLimiter, upstashLimiter, makeLimiter } from '../lib/server/ratelimit';
import type { WorkoutSession } from '../types';

let n = 0;
const newId = () => `f-${++n}`;
const loads = [5, 7.5, 10, 12.5, 14, 16, 18, 20];
const D = 864e5;
const plan = (extra: any = {}, hist: WorkoutSession[] = []) =>
  planSession({ type: 'Push', now: new Date(), localDate: '2026-01-01', history: buildHistory(hist), loads, newId, ...extra });

/** Bangun sesi selesai di hari tertentu dengan reps/beban untuk exercise tertentu. */
function done(daysAgo: number, id: string, weight: number, reps: number[], type: any = 'Push'): WorkoutSession {
  const ex = {
    exerciseId: id, exerciseName: EXERCISE_NAMES[id], equipmentType: 'Dumbbell' as const, isCompound: true, repMin: 8, repMax: 12,
    targetWeight: weight, targetReps: 8, targetSets: reps.length, technique: null,
    realizedSets: reps.map((r, i) => ({ id: `s${n++}`, setNumber: i + 1, actualWeight: weight, actualReps: r, rir: 2, isCompleted: true })),
  };
  return { id: `ss${n++}`, date: new Date(Date.now() - daysAgo * D).toISOString(), localDate: 'x', routineName: 'x', sessionType: type, exercises: [ex], isFinished: true, mesocycleId: 'm' };
}
const FLOOR = 'a1111111-1111-1111-1111-111111111111';

// ---- e1RM & prediksi ----
const sessions = [28, 21, 14, 7, 0].map((d, i) => done(d, FLOOR, 14, [8 + i, 8 + i, 8]));
const series = e1rmSeries(sessions, FLOOR);
assert.equal(series.length, 5);
assert.ok(series[4].e1rm > series[0].e1rm, 'e1RM harus naik');
assert.deepEqual(series.map((p) => p.date), [...series.map((p) => p.date)].sort());
const pred = predictE1rm(series, 30);
assert.equal(pred.status, 'ok'); assert.ok(pred.slopePerWeek > 0 && pred.projected! > pred.current);
assert.ok(pred.weeksToTarget === null || pred.weeksToTarget > 0);
assert.equal(predictE1rm(series.slice(0, 3)).status, 'insufficient');
const flat = [28, 21, 14, 7].map((d) => done(d, FLOOR, 14, [8, 8, 8]));
assert.equal(predictE1rm(e1rmSeries(flat, FLOOR), 40).status, 'no_trend');
assert.equal(predictE1rm(e1rmSeries(flat, FLOOR), 40).weeksToTarget, null);
assert.equal(trackedExercises(sessions)[0].exerciseId, FLOOR);

// ---- PR ----
const bests = bestsFromSessions(sessions);
const b = bests[FLOOR];
assert.equal(b.weight, 14); assert.equal(b.sessions, 5);
assert.equal(setPRs(b, [], { weight: 14, reps: 9 }), null, '9 reps = belum rekor (rekor 12 di 14kg)');
assert.deepEqual(setPRs(b, [], { weight: 14, reps: 13 }), { weight: false, rep: true, volume: true });
assert.equal(setPRs(b, [], { weight: 16, reps: 8 })!.weight, true);
assert.equal(setPRs(null, [], { weight: 99, reps: 99 }), null, 'sesi pertama tidak ada PR');
// set lain di sesi yang sama dihitung: set 1 rekor baru 13 -> set 2 dengan 13 bukan rekor lagi
assert.equal(setPRs(b, [{ weight: 14, reps: 13 }], { weight: 14, reps: 13 }), null);

// ---- substitusi cedera ----
const push = TEMPLATES.Push;
const sh = applyInjuries(push, ['shoulder']);
assert.ok(!sh.some((t) => t.name === 'One-Arm Shoulder Press') && sh.some((t) => t.name === 'Dumbbell Lateral Raise'));
assert.ok(!sh.some((t) => t.name === 'Incline Push-up'));
assert.equal(applyInjuries(TEMPLATES.Legs, ['knee']).some((t) => t.name === 'Dumbbell Hip Thrust'), true);
assert.equal(applyInjuries(push, []).length, push.length);
assert.ok(applyInjuries(push, ['wrist', 'shoulder', 'elbow']).length >= 2, 'sesi tidak boleh kosong');
const prop = buildProposal('shoulder', 'sharp', (id) => EXERCISE_NAMES[id]);
assert.equal(prop.days, 14); assert.ok(prop.warning && prop.warning.includes('dokter'));
assert.equal(buildProposal('knee', 'mild', (id) => EXERCISE_NAMES[id]).warning, null);
assert.ok(ALTERNATES.every((a) => EXERCISE_NAMES[a.exerciseId] === a.name));
// planner memakai injuryAreas
assert.ok(plan({ injuryAreas: ['shoulder'] }).exercises.some((e) => e.exerciseName === 'Dumbbell Lateral Raise'));

// ---- tujuan, prioritas, durasi ----
const base = plan();
const strength = plan({ goal: 'strength' });
assert.deepEqual([strength.exercises[0].repMin, strength.exercises[0].repMax], [5, 8]);
assert.deepEqual([strength.exercises[3].repMin, strength.exercises[3].repMax], [12, 20], 'isolasi tidak berubah');
const chestPrio = plan({ priority: 'chest' });
assert.equal(chestPrio.exercises[0].targetSets, Math.min(5, base.exercises[0].targetSets + 1));
assert.equal(chestPrio.exercises[1].targetSets, base.exercises[1].targetSets, 'bahu tidak ikut prioritas dada');
const short = plan({ sessionMinutes: 30 });
const mins = (s: WorkoutSession) => estimateMinutes(s.exercises.map((e) => ({ isCompound: e.isCompound, sets: e.targetSets })));
assert.ok(mins(base) > 30 && mins(short) <= 30.5, `durasi ${mins(short)}`);
assert.ok(short.exercises.length >= 3);
short.exercises.forEach((e) => assert.equal(e.realizedSets.length, e.targetSets));
assert.equal(plan({ sessionMinutes: 120 }).exercises.reduce((a, e) => a + e.targetSets, 0), base.exercises.reduce((a, e) => a + e.targetSets, 0));
assert.deepEqual(fitToDuration([{ isCompound: true, sets: 2 }], 1), [{ isCompound: true, sets: 2 }], 'tidak crash/loop tanpa batas');

// ---- attachContext: ghost & rekor kembali setelah reload ----
const fresh = plan();
const bare = { ...fresh, exercises: fresh.exercises.map((e) => ({ ...e, best: null, realizedSets: e.realizedSets.map((s) => ({ ...s, ghost: null })) })) };
const hist = buildHistory(sessions);
const ctx = attachContext(bare, hist, bests);
assert.equal(ctx.exercises[0].best!.weight, 14);
assert.equal(ctx.exercises[0].realizedSets[0].ghost!.weight, 14);

// ---- volume per otot ----
const vol = muscleSetsInWindow(sessions, new Date(), 7);
assert.ok(vol.chest > 0 && vol.triceps === vol.chest / 2);
assert.equal(volumeStatus(2, 'chest'), 'under'); assert.equal(volumeStatus(10, 'chest'), 'ok'); assert.equal(volumeStatus(30, 'chest'), 'high');

// ---- mesocycle ----
const sum = summarizeMesocycle(sessions, 3, 5);
assert.equal(sum.sessions, 5); assert.equal(sum.weeks, 5); assert.equal(sum.plannedSessions, 15);
assert.equal(sum.adherencePct, 33);
assert.ok(sum.exercises[0].changePct > 0 && sum.stalled.length === 0);
assert.ok(sum.underVolume.length > 0);
const mn = mesoNarrative(sum);
assert.ok(mn.verdict.includes('5/15') && mn.nextFocus.some((x: string) => x.includes('Konsistensi')));
assert.equal(summarizeMesocycle([], 3).sessions, 0);
assert.ok(mesoNarrative(summarizeMesocycle([], 3)).verdict.includes('Belum'));

(async () => {
  // ---- rate limit ----
  let t = 0;
  const mem = memoryLimiter(() => t);
  assert.equal(await mem.allow('u', 2, 1000), true); assert.equal(await mem.allow('u', 2, 1000), true);
  assert.equal(await mem.allow('u', 2, 1000), false);
  t = 1500; assert.equal(await mem.allow('u', 2, 1000), true, 'jendela baru');
  const calls: any[] = [];
  const counts = [1, 2, 3];
  const fakeFetch = (async (url: string, init: any) => {
    calls.push({ url, init });
    return { ok: true, json: async () => [{ result: counts.shift() }, { result: 1 }] };
  }) as any;
  const up = upstashLimiter('https://x.upstash.io/', 'tok', fakeFetch, () => 5000);
  assert.equal(await up.allow('k', 2, 1000), true); assert.equal(await up.allow('k', 2, 1000), true); assert.equal(await up.allow('k', 2, 1000), false);
  assert.ok(calls[0].url.endsWith('/pipeline') && calls[0].init.headers.Authorization === 'Bearer tok');
  assert.ok(JSON.parse(calls[0].init.body)[0][1].startsWith('rl:k:'));
  const failing = upstashLimiter('https://x', 't', (async () => { throw new Error('down'); }) as any, () => 0, memoryLimiter(() => 0));
  assert.equal(await failing.allow('k', 1, 1000), true); assert.equal(await failing.allow('k', 1, 1000), false, 'fallback memori tetap membatasi');
  assert.ok(makeLimiter({}) && makeLimiter({ url: 'u', token: 't' }));
  console.log('✅ semua tes fitur lolos');
})();

// ================= MEV/MAV: sinyal volume =================
import { computeVolumeSignals } from '../lib/workout/analytics';
import { explainDecision } from '../lib/engine/explain';
{
  const sessionWith = (daysAgo: number, sets: number, weight = 14, reps = 8) => done(daysAgo, FLOOR, weight, Array(sets).fill(reps));
  const now = new Date();

  // di bawah MEV + rutin latihan (2 sesi dalam 7 hari) -> add
  const low = computeVolumeSignals([sessionWith(1, 3), sessionWith(4, 3)], now, 3);
  assert.equal(low.chest, 'add');
  assert.equal(low.front_delt, undefined, 'front_delt mev 0 tidak ditambah');

  // di bawah MEV tapi jarang latihan (1 sesi) -> JANGAN tambah set, itu masalah adherence bukan program
  assert.equal(computeVolumeSignals([sessionWith(1, 3)], now, 3).chest, undefined);

  // di atas MAV dan stagnan (e1RM sama) -> trim
  const stalled = computeVolumeSignals([sessionWith(1, 5), sessionWith(3, 5), sessionWith(5, 5)], now, 3);
  assert.equal(stalled.chest, 'trim');

  // di atas MAV tapi progres bagus (beban naik) -> tahan, bukan trim (hindari memotong yang berhasil)
  const growing = computeVolumeSignals([sessionWith(1, 5, 16), sessionWith(3, 5, 14), sessionWith(5, 5, 14)], now, 3);
  assert.equal(growing.chest, undefined);

  // planner menerapkan sinyal & menjelaskan alasannya
  const baseP = plan();
  const withAdd = plan({ volumeSignals: { chest: 'add' } });
  const fp = (s: WorkoutSession) => s.exercises.find((e) => e.exerciseName === 'Dumbbell Floor Press')!;
  assert.equal(fp(withAdd).targetSets, Math.min(5, fp(baseP).targetSets + 1));
  assert.equal(withAdd.exercises.find((e) => e.exerciseName === 'One-Arm Shoulder Press')!.targetSets,
    baseP.exercises.find((e) => e.exerciseName === 'One-Arm Shoulder Press')!.targetSets, 'otot lain tidak ikut');
  assert.equal(fp(withAdd).decision!.facts.volumeAdjust, 'add:chest');
  assert.ok(explainDecision(fp(withAdd).decision!, 'X').includes('+1 set'));
  const withTrim = plan({ volumeSignals: { chest: 'trim' } });
  assert.equal(fp(withTrim).targetSets, Math.max(2, fp(baseP).targetSets - 1));
  assert.ok(explainDecision(fp(withTrim).decision!, 'X').includes('-1 set'));
  // sinyal bentrok (add + trim pada otot langsung yang sama) -> tidak ada perubahan
  // Bulgarian Split Squat melatih quads (1) dan glutes (1) secara langsung -> add + trim saling meniadakan.
  const legsBase = plan({ type: 'Legs' }), legsBoth = plan({ type: 'Legs', volumeSignals: { quads: 'add', glutes: 'trim' } });
  const bulg = (x: WorkoutSession) => x.exercises.find((e) => e.exerciseName === 'Bulgarian Split Squat')!;
  assert.equal(bulg(legsBoth).targetSets, bulg(legsBase).targetSets);
  assert.equal(bulg(legsBoth).decision!.facts.volumeAdjust, undefined);
  // otot tidak langsung (triceps di Floor Press = 0.5) tidak memicu penyesuaian
  const indirect = plan({ volumeSignals: { triceps: 'trim' } });
  assert.equal(fp(indirect).targetSets, fp(baseP).targetSets);
  // minggu deload tidak menambah set
  const deloadAdd = plan({ volumeSignals: { chest: 'add' }, weekNo: 5 });
  assert.equal(fp(deloadAdd).decision!.facts.volumeAdjust, undefined);
  // batas atas 5 set tetap dihormati
  assert.ok(plan({ volumeSignals: { chest: 'add' }, priority: 'chest' }).exercises.every((e) => e.targetSets <= 5));
  console.log('✅ semua tes MEV/MAV lolos');
}
