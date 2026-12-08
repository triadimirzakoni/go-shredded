declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { TEMPLATES, SESSION_LABEL, EXERCISE_NAMES, EXERCISE_MUSCLES, LEG_MINIMAL, CORE, splitFor, nextInSplit, normalizeSplitStyle } from '../lib/workout/templates';
import { coreFinisher, minimalLegExercise, pickSessionType } from '../lib/workout/rotation';
import { planSession, buildHistory, estimateMinutes } from '../lib/workout/planner';
import { gradeSession } from '../lib/engine/grader';
import { buildReportInput } from '../lib/workout/report';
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

// ---- split "fokus atas": tanpa leg day, kaki minimal ----
const LEGGY: SessionType[] = ['Legs', 'Lower', 'Full'];
for (const d of [2, 3, 4, 5, 6]) {
  const sp = splitFor(d, 'upper_focus');
  assert.equal(sp.length, d, `upper_focus ${d} hari = ${d} sesi`);
  assert.ok(!sp.some((t) => LEGGY.includes(t)), `upper_focus ${d} hari tidak boleh punya hari kaki`);
}
assert.deepEqual(splitFor(3, 'upper_focus'), ['Push', 'Pull', 'Upper']);
assert.deepEqual(splitFor(2, 'upper_focus'), ['Upper', 'Upper']);
assert.deepEqual(splitFor(3), ['Push', 'Pull', 'Legs'], 'bawaan tetap standar');
assert.equal(normalizeSplitStyle('upper_focus'), 'upper_focus');
assert.equal(normalizeSplitStyle(null), 'standard');
assert.equal(normalizeSplitStyle('aneh'), 'standard');

// rotasi upper_focus: Push -> Pull -> Upper -> Push, tidak pernah memilih Legs
assert.equal(pickSessionType([], new Date(), 3, 'upper_focus').type, 'Push');
assert.equal(pickSessionType([finishedAt('Push', 24)], new Date(), 3, 'upper_focus').type, 'Pull');
assert.equal(pickSessionType([finishedAt('Pull', 24)], new Date(), 3, 'upper_focus').type, 'Upper');
assert.equal(pickSessionType([finishedAt('Upper', 48)], new Date(), 3, 'upper_focus').type, 'Push');
const fromLegs = pickSessionType([finishedAt('Legs', 24)], new Date(), 3, 'upper_focus');
assert.ok(!LEGGY.includes(fromLegs.type), 'pindah dari split standar: sesi kaki terakhir tidak membuat Legs dipilih lagi');

// kaki minimal: hanya bila kaki tidak dilatih >= 6 hari, bergantian squat / hinge
const now = new Date();
assert.equal(minimalLegExercise([], now), LEG_MINIMAL.quads, 'belum pernah latihan kaki -> squat dulu');
assert.equal(minimalLegExercise([finishedAt('Legs', 3 * 24)], now), null, 'kaki dilatih 3 hari lalu -> tidak ditambah');
assert.equal(minimalLegExercise([finishedAt('Push', 24), finishedAt('Pull', 48)], now), LEG_MINIMAL.quads, 'sesi atas tidak dihitung sebagai latihan kaki');
const squatOnly = plan('Upper', at(7 * 24), [], { extra: [LEG_MINIMAL.quads] });
const squatDone: WorkoutSession = {
  ...squatOnly, isFinished: true, date: at(7 * 24).toISOString(),
  exercises: squatOnly.exercises.map((e) => ({ ...e, realizedSets: e.realizedSets.map((x) => ({ ...x, actualReps: 10, isCompleted: true })) })),
};
assert.equal(minimalLegExercise([squatDone], now), LEG_MINIMAL.hinge, 'minggu lalu squat -> minggu ini RDL');

// planner: gerakan kaki ditempel di akhir, nama sesi diberi tanda, tetap muat 60 menit
const withLeg = plan('Upper', now, [], { extra: [LEG_MINIMAL.quads], sessionMinutes: 60 });
assert.equal(withLeg.routineName, 'Upper Body Day + Kaki');
assert.equal(withLeg.exercises[withLeg.exercises.length - 1].exerciseName, 'Goblet Squat');
assert.ok(withLeg.exercises[withLeg.exercises.length - 1].targetSets >= 2);
assert.ok(estimateMinutes(withLeg.exercises.map((e) => ({ isCompound: e.isCompound, sets: e.targetSets }))) <= 60);
assert.equal(plan('Upper', now).routineName, 'Upper Body Day', 'tanpa tambahan: nama tetap');
const dup = plan('Legs', now, [], { extra: [LEG_MINIMAL.quads] });
assert.equal(dup.exercises.filter((e) => e.exerciseName === 'Goblet Squat').length, 1, 'tidak dobel bila sudah ada di template');
assert.equal(dup.routineName, 'Legs Day');
// ulasan mingguan tidak menagih volume kaki yang sengaja minimal
const { summarizeWeek } = require('../lib/workout/analytics');
const upperWeek = [finishedAt('Push', 24), finishedAt('Pull', 72)];
const { MUSCLE_LABEL } = require('../lib/engine/training');
const legLabels = ['quads', 'hamstrings', 'glutes'].map((m) => MUSCLE_LABEL[m]);
assert.ok(legLabels.every((l) => summarizeWeek(upperWeek, now, 3).underVolume.includes(l)), 'tanpa ignore: kaki dilaporkan');
const ignored = summarizeWeek(upperWeek, now, 3, ['quads', 'hamstrings', 'glutes']).underVolume as string[];
assert.ok(!legLabels.some((l) => ignored.includes(l)), `kaki tidak dilaporkan: ${ignored}`);
console.log('✅ tes split fokus atas lolos');

// ---- finisher core: perut bergantian + kegel, tidak pernah dipangkas durasi ----
const [abs1, keg1] = coreFinisher([]);
assert.equal(abs1.name, 'Reverse Crunch'); assert.equal(keg1, CORE.kegel);
const fin = plan('Upper', now, [], { extra: [LEG_MINIMAL.quads], finisher: coreFinisher([]), sessionMinutes: 45 });
const names = fin.exercises.map((e) => e.exerciseName);
assert.deepEqual(names.slice(-2), ['Reverse Crunch', 'Kegel (tahan 5 detik)'], 'finisher di paling akhir');
assert.ok(names.includes('Goblet Squat'), 'kaki minimal tetap ada sebelum finisher');
const keg = fin.exercises[fin.exercises.length - 1];
assert.equal(keg.targetSets, 2); assert.equal(keg.targetReps, 10); assert.equal(keg.decision, null, 'kegel tidak lewat engine');
assert.equal(keg.technique, null); assert.equal(keg.targetWeight, 0);
assert.equal(fin.exercises[fin.exercises.length - 2].targetSets, 2);
const tight = plan('Upper', now, [], { finisher: coreFinisher([]), sessionMinutes: 20 });
assert.deepEqual(tight.exercises.map((e) => e.exerciseName).slice(-2), ['Reverse Crunch', 'Kegel (tahan 5 detik)'], 'durasi mepet: finisher tidak dibuang');
const absDone: WorkoutSession = {
  ...fin, isFinished: true, date: at(48).toISOString(),
  exercises: fin.exercises.map((e) => ({ ...e, realizedSets: e.realizedSets.map((x) => ({ ...x, actualReps: 12, isCompleted: true })) })),
};
assert.equal(coreFinisher([absDone])[0].name, 'Dead Bug', 'sesi lalu Reverse Crunch -> sekarang Dead Bug');
const next = plan('Push', now, [absDone], { finisher: coreFinisher([absDone]) });
assert.equal(next.exercises.find((e) => e.exerciseName === 'Kegel (tahan 5 detik)')!.targetReps, 10, 'kegel tetap 10 meski sesi lalu lebih');
assert.ok(next.exercises.find((e) => e.exerciseName === 'Kegel (tahan 5 detik)')!.realizedSets[0].ghost, 'ghost kegel tetap muncul');
assert.ok(EXERCISE_NAMES[CORE.kegel.exerciseId] && EXERCISE_MUSCLES[CORE.abs[1].exerciseId].abs === 1);
// rapor tetap bisa dihitung dengan latihan tanpa beban & tanpa keputusan engine
const rapor = buildReportInput(absDone, [absDone], loads, []);
assert.ok(Number.isFinite(rapor.grade.score) && rapor.grade.score > 0, 'rapor tetap terhitung dengan finisher');
console.log('✅ tes finisher core lolos');

// ---- tanpa band: gerakan band diganti dumbbell ----
const { applyEquipment } = require('../lib/workout/substitutions');
const { NO_BAND, ALTERNATES } = require('../lib/workout/templates');
const isBand = (e: any) => e.equipmentType === 'Resistance Band';
for (const type of ['Push', 'Pull', 'Upper', 'Legs', 'Lower', 'Full'] as SessionType[]) {
  const s1 = plan(type, now, [], { noBands: true, finisher: coreFinisher([]) });
  assert.ok(!s1.exercises.some(isBand), `${type} tanpa band masih ada gerakan band`);
  assert.equal(new Set(s1.exercises.map((e) => e.exerciseId)).size, s1.exercises.length, `${type} ada latihan ganda`);
}
const pushNB = plan('Push', now, [], { noBands: true });
assert.ok(pushNB.exercises.some((e) => e.exerciseName === 'Dumbbell Overhead Tricep Extension'), 'triceps tetap dilatih');
assert.equal(pushNB.exercises.find((e) => e.exerciseName === 'Dumbbell Overhead Tricep Extension')!.equipmentType, 'Dumbbell');
const pullNB = plan('Pull', now, [], { noBands: true });
assert.ok(pullNB.exercises.some((e) => e.exerciseName === 'Dumbbell Rear Delt Fly'), 'bahu belakang tetap dilatih');
assert.ok(pullNB.exercises.find((e) => e.exerciseName === 'Dumbbell Rear Delt Fly')!.targetWeight > 0, 'pakai beban dumbbell yang ada');
assert.ok(plan('Push', now).exercises.some(isBand), 'punya band (bawaan tes): gerakan band tetap ada');
// pengganti cedera yang berupa band juga ikut diganti; pengganti tidak digandakan
const pullApart = ALTERNATES.find((a: any) => a.name === 'Band Pull-Apart');
const swapped = applyEquipment([pullApart, NO_BAND[1]], { bands: false });
assert.deepEqual(swapped.map((e: any) => e.name), ['Dumbbell Rear Delt Fly']);
assert.equal(applyEquipment([pullApart], { bands: true })[0], pullApart);
assert.equal(TEMPLATES.Pull[0].name, 'Pull-up', 'nama pull-up tidak lagi menyebut band');
// sesi lama berisi band yang belum disentuh -> disusun ulang; yang sudah dikerjakan dibiarkan
const { isTouched, usesMissingEquipment } = require('../lib/workout/repository');
const oldPush = plan('Push', now); // dibuat dengan aturan lama (ada band)
assert.equal(isTouched(oldPush), false);
assert.equal(usesMissingEquipment(oldPush, { bandLevels: [] }), true);
assert.equal(usesMissingEquipment(oldPush, { bandLevels: [2] }), false, 'punya band: biarkan');
assert.equal(usesMissingEquipment(pushNB, { bandLevels: [] }), false);
const started = { ...oldPush, exercises: oldPush.exercises.map((e, i) => i ? e : { ...e, realizedSets: e.realizedSets.map((x, j) => j ? x : { ...x, isCompleted: true, actualReps: 10 }) }) };
assert.equal(isTouched(started), true, 'sudah ada set selesai: jangan diubah');
assert.equal(isTouched({ ...oldPush, exercises: oldPush.exercises.map((e) => ({ ...e, realizedSets: e.realizedSets.map((x) => ({ ...x, actualReps: 8 })) })) }), true, 'angka sudah diketik juga dianggap disentuh');
console.log('✅ tes tanpa band lolos');
