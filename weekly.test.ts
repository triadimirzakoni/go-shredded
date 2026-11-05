declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { FULL_B, TEMPLATES, EXERCISE_NAMES, EXERCISE_MUSCLES, SESSION_LABEL, splitFor, templatesFor } from '../lib/workout/templates';
import { planSession, buildHistory, nextFullVariant, estimateMinutes } from '../lib/workout/planner';
import { pickSessionType } from '../lib/workout/rotation';
import { summarizeWeek, weekNarrative } from '../lib/workout/analytics';
import { applyInjuries } from '../lib/workout/substitutions';
import type { WorkoutSession } from '../types';

let n = 0;
const newId = () => `w-${++n}`;
const loads = [5, 7.5, 10, 12.5, 14, 16, 18, 20];
const D = 864e5;
const FLOOR = 'a1111111-1111-1111-1111-111111111111', ROW = 'b2222222-2222-2222-2222-222222222222';

// ================= Full Body A/B =================
const directs = (list: typeof FULL_B) => new Set(list.flatMap((e) => Object.entries(e.muscles).filter(([, w]) => w >= 1).map(([m]) => m)));
const A = TEMPLATES.Full;
assert.notDeepEqual(A.map((e) => e.exerciseId), FULL_B.map((e) => e.exerciseId), 'A dan B harus berbeda');
assert.equal(new Set(FULL_B.map((e) => e.exerciseId)).size, FULL_B.length, 'B tanpa latihan ganda');
// tiap kelompok besar kena langsung di KEDUA hari -> 2x/minggu pada split 2 hari
for (const m of ['chest', 'back', 'quads', 'hamstrings', 'glutes']) {
  assert.ok(directs(A).has(m), `A tidak melatih ${m}`);
  assert.ok(directs(FULL_B).has(m), `B tidak melatih ${m}`);
}
assert.equal(templatesFor('Full', 'B'), FULL_B); assert.equal(templatesFor('Full', 'A'), TEMPLATES.Full); assert.equal(templatesFor('Full'), TEMPLATES.Full);
assert.equal(templatesFor('Push', 'B'), TEMPLATES.Push, 'varian tidak berlaku untuk tipe lain');
for (const e of FULL_B) assert.ok(EXERCISE_NAMES[e.exerciseId] && EXERCISE_MUSCLES[e.exerciseId]);

const plan = (extra: any = {}, hist: WorkoutSession[] = []) =>
  planSession({ type: 'Full', now: new Date(), localDate: '2026-01-01', history: buildHistory(hist), loads, newId, ...extra });
const a = plan({ variant: 'A' }), b = plan({ variant: 'B' });
assert.equal(a.routineName, 'Full Body A Day'); assert.equal(b.routineName, 'Full Body B Day');
assert.deepEqual(b.exercises.map((e) => e.exerciseName), FULL_B.map((e) => e.name));
assert.equal(plan().routineName, 'Full Body Day', 'tanpa varian: nama lama tetap');
for (const s of [a, b]) assert.ok(estimateMinutes(s.exercises.map((e) => ({ isCompound: e.isCompound, sets: e.targetSets }))) <= 60);
// cedera bekerja pada varian B: lutut -> Bulgarian dibuang
assert.ok(!applyInjuries(FULL_B, ['knee']).some((e) => e.name === 'Bulgarian Split Squat'));

// nextFullVariant: bergantian berdasarkan nama rutin sesi Full terakhir
const fin = (variantName: string, daysAgo: number, type: any = 'Full'): WorkoutSession =>
  ({ ...plan({ variant: 'A' }), sessionType: type, routineName: variantName, isFinished: true, date: new Date(Date.now() - daysAgo * D).toISOString() });
assert.equal(nextFullVariant([]), 'A');
assert.equal(nextFullVariant([fin('Full Body A Day', 3)]), 'B');
assert.equal(nextFullVariant([fin('Full Body B Day', 3)]), 'A');
assert.equal(nextFullVariant([fin('Full Body A Day', 6), fin('Full Body B Day', 3)]), 'A', 'pakai yang terbaru');
assert.equal(nextFullVariant([fin('Full Body Day', 3)]), 'B', 'data lama tanpa varian dianggap A');
assert.equal(nextFullVariant([fin('Push Day', 1, 'Push'), fin('Full Body B Day', 5)]), 'A', 'sesi non-Full diabaikan');
// progres dibagi: Floor Press dari A menaikkan beban di sesi lain yang memuatnya
const aDone = { ...a, isFinished: true, date: new Date(Date.now() - 4 * D).toISOString(),
  exercises: a.exercises.map((e) => ({ ...e, realizedSets: e.realizedSets.map((x) => ({ ...x, actualWeight: e.targetWeight, actualReps: e.repMax, isCompleted: true })) })) };
assert.ok(plan({ variant: 'A' }, [aDone]).exercises[0].targetWeight > a.exercises[0].targetWeight);
// rotasi 2 hari tetap menghasilkan Full
assert.equal(pickSessionType([aDone], new Date(), 2).type, 'Full');
assert.deepEqual(splitFor(2), ['Full', 'Full']); assert.equal(SESSION_LABEL.Full, 'Full Body');

// ================= Ulasan mingguan =================
const now = new Date();
const sess = (daysAgo: number, weight: number, reps: number, sets = 3, rir: number | null = 2, id = FLOOR): WorkoutSession => ({
  id: `x${n++}`, date: new Date(now.getTime() - daysAgo * D).toISOString(), localDate: 'x', routineName: 'x', sessionType: 'Push', isFinished: true, mesocycleId: 'm',
  exercises: [{ exerciseId: id, exerciseName: EXERCISE_NAMES[id], equipmentType: 'Dumbbell', isCompound: true, repMin: 8, repMax: 12, targetWeight: weight, targetReps: 8, targetSets: sets, technique: null,
    realizedSets: Array.from({ length: sets }, (_, i) => ({ id: `r${n++}`, setNumber: i + 1, actualWeight: weight, actualReps: reps, rir, isCompleted: true })) }],
});

// minggu kosong
const empty = summarizeWeek([], now, 3);
assert.deepEqual([empty.sessions, empty.sets, empty.tonnage, empty.setsChangePct, empty.avgRir], [0, 0, 0, null, null]);
assert.deepEqual(empty.underVolume, [], 'tanpa sesi tidak ada klaim volume rendah');
assert.ok(weekNarrative(empty).headline.includes('Belum ada sesi'));

// minggu ini 2 sesi (6 set x 14kg x 10) vs minggu lalu 1 sesi (3 set x 12kg x 10)
const wk = summarizeWeek([sess(1, 14, 10), sess(3, 14, 10), sess(9, 12, 10)], now, 3);
assert.equal(wk.sessions, 2); assert.equal(wk.target, 3); assert.equal(wk.adherencePct, 67);
assert.equal(wk.sets, 6); assert.equal(wk.prevSets, 3); assert.equal(wk.setsChangePct, 100);
assert.equal(wk.tonnage, 6 * 14 * 10); assert.equal(wk.prevTonnage, 3 * 12 * 10);
assert.equal(wk.tonnageChangePct, Math.round(((840 - 360) / 360) * 100));
assert.equal(wk.avgRir, 2);
// e1RM minggu ini (14kg) > sebelum minggu ini (12kg) -> improved
assert.equal(wk.improved.length, 1); assert.equal(wk.improved[0].name, 'Dumbbell Floor Press'); assert.ok(wk.improved[0].to > wk.improved[0].from);
assert.ok(wk.underVolume.includes('Punggung'), 'punggung tidak dilatih -> di bawah minimum');

// tidak ada pembanding minggu lalu -> persen null, bukan NaN/Infinity
const first = summarizeWeek([sess(1, 14, 10)], now, 3);
assert.equal(first.setsChangePct, null); assert.equal(first.tonnageChangePct, null); assert.deepEqual(first.improved, []);

// batas jendela: sesi 8 hari lalu masuk minggu lalu, bukan minggu ini
const edge = summarizeWeek([sess(8, 14, 10), sess(1, 14, 10)], now, 3);
assert.equal(edge.sessions, 1); assert.equal(edge.prevSets, 3);

// bodyweight (beban 0) tidak menambah tonase tapi tetap dihitung sebagai set
const bw = summarizeWeek([sess(1, 0, 15, 3, 2, 'a3333333-3333-3333-3333-333333333333')], now, 3);
assert.equal(bw.tonnage, 0); assert.equal(bw.sets, 3);

// kepatuhan tidak melebihi 100%
assert.equal(summarizeWeek([sess(1, 14, 10), sess(2, 14, 10), sess(3, 14, 10), sess(4, 14, 10)], now, 3).adherencePct, 100);

// narasi
const nar = weekNarrative(wk);
assert.ok(nar.headline.includes('2/3') && nar.notes.some((x: string) => x.includes('Naik minggu ini')));
assert.ok(nar.notes.length <= 4);
const drop = weekNarrative(summarizeWeek([sess(1, 8, 8, 3), sess(10, 20, 10, 5)], now, 3));
assert.ok(drop.notes.some((x: string) => x.includes('Tonase turun')));
const hard = weekNarrative(summarizeWeek([sess(1, 14, 10, 3, 0)], now, 3));
assert.ok(hard.notes.some((x: string) => x.includes('RIR rata-rata sangat rendah')));
const noRir = weekNarrative(summarizeWeek([sess(1, 14, 10, 3, null)], now, 3));
assert.ok(noRir.notes.some((x: string) => x.includes('RIR belum diisi')));
const spike = weekNarrative(summarizeWeek([sess(1, 20, 12, 5), sess(2, 20, 12, 5), sess(10, 10, 8, 3)], now, 3));
assert.ok(spike.notes.some((x: string) => x.includes('lonjakan')));

console.log('✅ semua tes Full A/B & ulasan mingguan lolos');
