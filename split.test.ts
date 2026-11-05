declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { TEMPLATES, SESSION_LABEL, EXERCISE_NAMES, EXERCISE_MUSCLES, splitFor, nextInSplit } from '../lib/workout/templates';
import { pickSessionType } from '../lib/workout/rotation';
import { planSession, buildHistory, estimateMinutes } from '../lib/workout/planner';
import { gradeSession } from '../lib/engine/grader';
import type { SessionType, WorkoutSession } from '../types';

let n = 0;
const newId = () => `s-${++n}`;
const loads = [5, 7.5, 10, 12.5, 14, 16, 18, 20];
const H = 3.6e6;
const at = (h: number) => new Date(Date.now() - h * H);
const plan = (type: SessionType, now: Date, finished: WorkoutSession[] = [], extra: any = {}) =>
  planSession({ type, now, localDate: '2026-01-01', history: buildHistory(finished), loads, newId, ...extra });
const finishedAt = (type: SessionType, hoursAgo: number): WorkoutSession => {
  const s = plan(type, at(hoursAgo));
  return {
    ...s, isFinished: true, date: at(hoursAgo).toISOString(),
    exercises: s.exercises.map((e) => ({ ...e, realizedSets: e.realizedSets.map((x) => ({ ...x, actualWeight: e.targetWeight, actualReps: 10, isCompleted: true })) })),
  };
};

// ---- definisi split ----
assert.deepEqual(splitFor(2), ['Full', 'Full']);
assert.deepEqual(splitFor(3), ['Push', 'Pull', 'Legs']);
assert.deepEqual(splitFor(4), ['Upper', 'Lower', 'Upper', 'Lower']);
assert.equal(splitFor(5).length, 5); assert.equal(splitFor(6).length, 6);
assert.deepEqual(splitFor(99), ['Push', 'Pull', 'Legs'], 'nilai aneh -> default PPL');
for (const d of [2, 3, 4, 5, 6]) assert.equal(splitFor(d).length, d, `${d} hari = ${d} sesi per siklus`);
// tiap otot besar tersentuh dalam siklus mana pun
for (const d of [2, 3, 4, 5, 6]) {
  const hit = new Set<string>();
  for (const t of new Set(splitFor(d))) for (const e of TEMPLATES[t]) for (const [m, w] of Object.entries(e.muscles)) if (w >= 1) hit.add(m);
  for (const m of ['chest', 'back', 'quads', 'hamstrings', 'glutes']) assert.ok(hit.has(m), `${m} hilang di split ${d} hari`);
}

// ---- nextInSplit ----
assert.equal(nextInSplit('Upper', splitFor(4)), 'Lower');
assert.equal(nextInSplit('Lower', splitFor(4)), 'Upper');
assert.equal(nextInSplit('Legs', splitFor(5)), 'Upper');
assert.equal(nextInSplit('Lower', splitFor(5)), 'Push', 'siklus melingkar');
assert.equal(nextInSplit('Full', splitFor(2)), 'Full');
assert.equal(nextInSplit('Push', splitFor(4)), undefined, 'bukan bagian split');
assert.equal(nextInSplit(undefined, splitFor(3)), undefined);

// ---- integritas template ----
for (const type of Object.keys(TEMPLATES) as SessionType[]) {
  const list = TEMPLATES[type];
  assert.ok(list.length >= 3, `${type} terlalu sedikit latihan`);
  assert.equal(new Set(list.map((e) => e.exerciseId)).size, list.length, `${type} punya latihan ganda`);
  for (const e of list) {
    assert.ok(EXERCISE_NAMES[e.exerciseId] && Object.keys(EXERCISE_MUSCLES[e.exerciseId]).length > 0);
    assert.ok(e.repMin < e.repMax && e.startSets >= 2 && e.startSets <= 5);
  }
  assert.ok(SESSION_LABEL[type]);
  const s = plan(type, new Date());
  assert.equal(s.sessionType, type); assert.equal(s.routineName, `${SESSION_LABEL[type]} Day`);
  assert.ok(estimateMinutes(s.exercises.map((e) => ({ isCompound: e.isCompound, sets: e.targetSets }))) <= 60, `${type} > 60 menit pada default`);
}

// ---- progres dibagi lintas split (exerciseId sama) ----
const pushDone = finishedAt('Push', 100);
pushDone.exercises[0].realizedSets.forEach((x) => (x.actualReps = 12)); // floor press capai batas atas
const upper = plan('Upper', new Date(), [pushDone]);
const floor = upper.exercises.find((e) => e.exerciseName === 'Dumbbell Floor Press')!;
assert.ok(floor.targetWeight > pushDone.exercises[0].targetWeight, 'riwayat Push harus menaikkan beban Floor Press di sesi Upper');
assert.ok(floor.realizedSets[0].ghost, 'ghost ikut terbawa lintas split');

// ---- rotasi ----
assert.equal(pickSessionType([], new Date(), 4).type, 'Upper');
assert.equal(pickSessionType([], new Date(), 2).type, 'Full');
// 4 hari: Upper kemarin (24 jam) -> Lower (kaki belum pernah dilatih)
let c = pickSessionType([finishedAt('Upper', 24)], new Date(), 4);
assert.equal(c.type, 'Lower'); assert.equal(c.reason, 'rotation');
// 4 hari: Lower 2 hari lalu (48 jam) + Upper sebelumnya -> kembali Upper
c = pickSessionType([finishedAt('Lower', 48), finishedAt('Upper', 96)], new Date(), 4);
assert.equal(c.type, 'Upper');
// 2 hari full body: Full 10 jam lalu -> otot belum pulih, tidak ada alternatif lebih baik -> tetap Full (rotation)
c = pickSessionType([finishedAt('Full', 10)], new Date(), 2);
assert.equal(c.type, 'Full'); assert.equal(c.reason, 'rotation');
assert.deepEqual(Object.keys(c.recovery), ['Full']);
// user mengganti dari 3 -> 4 hari: sesi terakhir 'Push' bukan bagian split -> jatuh ke pilihan paling pulih, tidak crash
c = pickSessionType([finishedAt('Push', 30)], new Date(), 4);
assert.ok(['Upper', 'Lower'].includes(c.type));
assert.equal(c.type, 'Lower', 'Lower lebih pulih daripada Upper setelah Push');
// 5 hari: Lower -> Push (melingkar)
assert.equal(pickSessionType([finishedAt('Lower', 48)], new Date(), 5).type, 'Push');
// default tanpa argumen = 3 hari (kompatibel dengan kode lama)
assert.equal(pickSessionType([finishedAt('Push', 24)], new Date()).type, 'Pull');

// ---- durasi memangkas Upper (6 latihan) ----
const upperShort = plan('Upper', new Date(), [], { sessionMinutes: 30 });
assert.ok(upperShort.exercises.length >= 3 && upperShort.exercises.length < TEMPLATES.Upper.length || upperShort.exercises.reduce((a, e) => a + e.targetSets, 0) < upper.exercises.reduce((a, e) => a + e.targetSets, 0));
assert.ok(estimateMinutes(upperShort.exercises.map((e) => ({ isCompound: e.isCompound, sets: e.targetSets }))) <= 30.5);

// ---- grader: recovery per tipe sesi ----
const g = (t: any) => gradeSession([], t).recoveryHours;
assert.equal(g('Push'), 48); assert.equal(g('Upper'), 48);
assert.equal(g('Legs'), 72); assert.equal(g('Lower'), 72); assert.equal(g('Full'), 72);

console.log('✅ semua tes split lolos');
