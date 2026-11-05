declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { planSession, adjustForReadiness, buildHistory } from '../lib/workout/planner';
import { pickSessionType } from '../lib/workout/rotation';
import { buildReportInput, fallbackNarrative } from '../lib/workout/report';
import { explainDecision } from '../lib/engine/explain';
import { localDateString } from '../lib/workout/date';
import type { WorkoutSession } from '../types';

let n = 0;
const newId = () => `id-${++n}`;
const loads = [5, 7.5, 10, 12.5, 14, 16, 18, 20];
const H = 3.6e6;
const at = (hoursAgo: number) => new Date(Date.now() - hoursAgo * H);

const plan = (type: 'Push' | 'Pull' | 'Legs', now: Date, finished: WorkoutSession[] = [], experience: any = 'Intermediate', weekNo = 1) =>
  planSession({ type, now, localDate: localDateString(now), history: buildHistory(finished), loads, experience, weekNo, newId });

/** Tandai sesi selesai dengan reps tertentu per set. */
const complete = (s: WorkoutSession, reps: (ex: any) => number, rir: number | null = 2): WorkoutSession => ({
  ...s, isFinished: true,
  exercises: s.exercises.map((ex) => ({
    ...ex, realizedSets: ex.realizedSets.map((x) => ({ ...x, actualWeight: ex.targetWeight, actualReps: reps(ex), rir, isCompleted: true })),
  })),
});

// 1. sesi pertama: beginner -> beban di-snap ke inventory (14*0.6=8 -> 7.5)
const first = plan('Push', new Date());
const floor = first.exercises[0];
assert.equal(floor.decision!.action, 'start');
assert.ok(loads.includes(plan('Push', new Date(), [], 'Intermediate').exercises[0].targetWeight));
assert.equal(plan('Push', new Date(), [], 'Beginner').exercises[0].targetWeight, 7.5);
assert.ok(floor.realizedSets.every((s) => s.rir === null), 'RIR tidak boleh punya default palsu');

// 2. progres: semua set capai repMax -> beban naik ke beban yang ADA
const done1 = complete(plan('Push', at(100)), (ex) => ex.repMax);
const s2 = plan('Push', new Date(), [done1]);
const fp1 = done1.exercises[0], fp2 = s2.exercises[0];
assert.ok(fp2.targetWeight > fp1.targetWeight && loads.includes(fp2.targetWeight));
assert.equal(fp2.targetReps, fp2.repMin);
// bodyweight tidak pernah dapat beban
assert.equal(s2.exercises[2].targetWeight, 0);

// 3. ghost: set sesi sebelumnya terbawa
const done2 = complete(plan('Push', at(100)), () => 9);
const g = plan('Push', new Date(), [done2]).exercises[0].realizedSets[0].ghost;
assert.deepEqual([g!.reps, g!.rir], [9, 2]);

// 4. readiness: tidur 5 jam -> -1 set per latihan, min 2
const base = plan('Push', new Date());
const adj = adjustForReadiness(base, { sleepHours: 5, soreness: 3, stress: 3 });
assert.ok(adj.note);
adj.session.exercises.forEach((e, i) => assert.equal(e.targetSets, Math.max(2, base.exercises[i].targetSets - 1)));
assert.equal(adjustForReadiness(base, { sleepHours: 8, soreness: 2, stress: 2 }).note, null);

// 5. mesocycle: minggu deload -> volume turun
const deload = plan('Push', new Date(), [], 'Intermediate', 5);
assert.ok(deload.exercises[0].targetSets < base.exercises[0].targetSets);

// 6. rotasi: sesi pertama = Push; lalu Push -> Pull
assert.equal(pickSessionType([], new Date()).type, 'Push');
const pushYesterday = complete(plan('Push', at(24)), () => 10);
const c = pickSessionType([{ ...pushYesterday, date: at(24).toISOString() }], new Date());
assert.equal(c.type, 'Pull'); assert.equal(c.reason, 'rotation');

// 7. adaptive skip: Pull 5 jam lalu, Legs 20 jam lalu -> rotasi ke Legs (recovery ~28%) tapi geser ke Push
const pull = { ...complete(plan('Pull', at(5)), () => 10), date: at(5).toISOString() };
const legs = { ...complete(plan('Legs', at(20)), () => 10), date: at(20).toISOString() };
const skip = pickSessionType([pull, legs], new Date());
assert.equal(skip.type, 'Push'); assert.equal(skip.reason, 'adaptive_skip');
assert.ok(skip.recovery.Legs! < 50);

// 8. report deterministik + narasi offline + penjelasan
const finished = [{ ...done1, date: at(1).toISOString() }];
const rep = buildReportInput(finished[0], finished, loads);
assert.ok(rep.grade.score >= 80, `skor top-of-range harusnya tinggi, dapat ${rep.grade.score}`);
assert.equal(rep.grade.breakdown.adherence, 100);
const nar = fallbackNarrative(rep);
assert.equal(nar.highlights.length, 3);
assert.ok(rep.exercises[0].why.includes('naik') || rep.exercises[0].why.includes('Tahan') || rep.exercises[0].why.length > 10);
assert.ok(explainDecision(fp2.decision!, 'X').length > 10);

// 9. sesi kosong -> skor rendah, tidak crash
const empty = { ...plan('Pull', new Date()), isFinished: true };
assert.equal(buildReportInput(empty, [empty], loads).grade.breakdown.adherence, 0);

// 10. tanggal lokal format YYYY-MM-DD
assert.match(localDateString(), /^\d{4}-\d{2}-\d{2}$/);
console.log('✅ semua tes workout lolos');
