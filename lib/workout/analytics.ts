// Analitik murni dari riwayat sesi: e1RM, volume per otot, prediksi goal, PR, ringkasan mesocycle.
import { Best, MUSCLE_LABEL, VOLUME_LANDMARKS, detectPRs, e1rm, weeklyMuscleVolume } from '../engine/training';
import type { PRFlags, WorkoutSession } from '../../types';
import { EXERCISE_MUSCLES, EXERCISE_NAMES } from './templates';

const DAY = 864e5;
export type HistoricalBest = Best & { sessions: number };

// ---------- e1RM ----------
export interface E1rmPoint { date: string; e1rm: number; weight: number; reps: number }

export function e1rmSeries(finished: WorkoutSession[], exerciseId: string): E1rmPoint[] {
  const pts: E1rmPoint[] = [];
  for (const s of finished) {
    const ex = s.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex || ex.equipmentType === 'Resistance Band') continue; // level band bukan kg
    let best: E1rmPoint | null = null;
    for (const x of ex.realizedSets) {
      if (!x.isCompleted || x.actualWeight <= 0 || x.actualReps <= 0 || x.actualReps > 15) continue;
      const v = e1rm(x.actualWeight, x.actualReps);
      if (!best || v > best.e1rm) best = { date: s.date, e1rm: Math.round(v * 10) / 10, weight: x.actualWeight, reps: x.actualReps };
    }
    if (best) pts.push(best);
  }
  return pts.sort((a, b) => a.date.localeCompare(b.date));
}

/** Latihan yang punya data beban (bukan bodyweight), diurutkan dari paling sering. */
export function trackedExercises(finished: WorkoutSession[]) {
  const map = new Map<string, number>();
  for (const s of finished) for (const ex of s.exercises) {
    if (ex.equipmentType === 'Resistance Band') continue;
    if (ex.realizedSets.some((x) => x.isCompleted && x.actualWeight > 0)) map.set(ex.exerciseId, (map.get(ex.exerciseId) ?? 0) + 1);
  }
  return [...map.entries()].map(([exerciseId, sessions]) => ({ exerciseId, name: EXERCISE_NAMES[exerciseId] ?? exerciseId, sessions }))
    .sort((a, b) => b.sessions - a.sessions);
}

// ---------- Prediksi goal ----------
export interface Prediction {
  status: 'ok' | 'insufficient' | 'no_trend';
  points: number; slopePerWeek: number; current: number; r2: number;
  projected: number | null; // e1RM pada horizon
  weeksToTarget: number | null;
}

export function predictE1rm(series: E1rmPoint[], target?: number, horizonWeeks = 4): Prediction {
  const n = series.length;
  const blank = { points: n, slopePerWeek: 0, current: series[n - 1]?.e1rm ?? 0, r2: 0, projected: null, weeksToTarget: null };
  if (n < 4) return { status: 'insufficient', ...blank };
  const t0 = Date.parse(series[0].date);
  const xs = series.map((p) => (Date.parse(p.date) - t0) / (7 * DAY));
  if (xs[n - 1] < 2) return { status: 'insufficient', ...blank }; // minimal rentang 2 minggu
  const ys = series.map((p) => p.e1rm);
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0), sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = my - slope * mx;
  const ssTot = ys.reduce((a, y) => a + (y - my) ** 2, 0);
  const ssRes = ys.reduce((a, y, i) => a + (y - (intercept + slope * xs[i])) ** 2, 0);
  const r2 = ssTot === 0 ? 0 : Math.max(0, 1 - ssRes / ssTot);
  const fittedNow = intercept + slope * xs[n - 1];
  const round = (v: number) => Math.round(v * 10) / 10;
  let weeksToTarget: number | null = null;
  if (target !== undefined && target > fittedNow && slope > 0.05) {
    const w = (target - fittedNow) / slope;
    weeksToTarget = w <= 52 ? Math.ceil(w) : null;
  }
  const status = slope <= 0.05 && target !== undefined && target > fittedNow ? 'no_trend' : 'ok';
  return { status, points: n, slopePerWeek: round(slope), current: round(fittedNow), r2: round(r2 * 100) / 100, projected: round(fittedNow + slope * horizonWeeks), weeksToTarget };
}

// ---------- Volume per otot ----------
export interface MuscleTarget { mev: number; mav: number }
const BIG: MuscleTarget = { mev: VOLUME_LANDMARKS.mev, mav: VOLUME_LANDMARKS.mav };
const SMALL: MuscleTarget = { mev: 6, mav: 12 };
export const MUSCLE_TARGETS: Record<string, MuscleTarget> = {
  chest: BIG, back: BIG, quads: BIG, hamstrings: BIG, glutes: BIG,
  front_delt: { mev: 0, mav: 8 }, side_delt: SMALL, rear_delt: SMALL, biceps: SMALL, triceps: SMALL,
};
export { MUSCLE_LABEL };

export function muscleSetsInWindow(finished: WorkoutSession[], now: Date, days = 7): Record<string, number> {
  const since = now.getTime() - days * DAY;
  const sets = finished.filter((s) => Date.parse(s.date) >= since)
    .flatMap((s) => s.exercises.flatMap((ex) => ex.realizedSets.filter((x) => x.isCompleted).map(() => ({ exerciseId: ex.exerciseId }))));
  return weeklyMuscleVolume(sets, EXERCISE_MUSCLES);
}

export type VolumeStatus = 'under' | 'ok' | 'high';
export function volumeStatus(sets: number, m: string): VolumeStatus {
  const t = MUSCLE_TARGETS[m] ?? BIG;
  return sets < t.mev ? 'under' : sets > t.mav ? 'high' : 'ok';
}

// ---------- PR ----------
export function bestsFromSessions(finished: WorkoutSession[]): Record<string, HistoricalBest> {
  const out: Record<string, HistoricalBest> = {};
  for (const s of finished) for (const ex of s.exercises) {
    const done = ex.realizedSets.filter((x) => x.isCompleted && x.actualReps > 0);
    if (!done.length) continue;
    const b = (out[ex.exerciseId] ??= { weight: 0, repsAtWeight: {}, volume: 0, sessions: 0 });
    b.sessions++;
    for (const x of done) {
      b.weight = Math.max(b.weight, x.actualWeight);
      const k = String(x.actualWeight);
      b.repsAtWeight[k] = Math.max(b.repsAtWeight[k] ?? 0, x.actualReps);
      b.volume = Math.max(b.volume, x.actualWeight * x.actualReps);
    }
  }
  return out;
}

/** PR untuk satu set, dibanding rekor historis DAN set lain di sesi yang sama. Sesi pertama latihan -> tidak ada PR. */
export function setPRs(best: HistoricalBest | null | undefined, others: { weight: number; reps: number }[], set: { weight: number; reps: number }): PRFlags | null {
  if (!best || best.sessions === 0 || set.reps <= 0) return null;
  const merged: Best = { weight: best.weight, repsAtWeight: { ...best.repsAtWeight }, volume: best.volume };
  for (const o of others) {
    if (o.reps <= 0) continue;
    merged.weight = Math.max(merged.weight, o.weight);
    const k = String(o.weight);
    merged.repsAtWeight[k] = Math.max(merged.repsAtWeight[k] ?? 0, o.reps);
    merged.volume = Math.max(merged.volume, o.weight * o.reps);
  }
  const r = detectPRs(set, merged);
  const flags: PRFlags = { weight: r.weightPR, rep: r.repPR, volume: r.volumePR };
  return flags.weight || flags.rep || flags.volume ? flags : null;
}

// ---------- Ringkasan mesocycle ----------
export interface MesoSummary {
  sessions: number; plannedSessions: number; adherencePct: number; weeks: number;
  avgRir: number | null; totalSets: number;
  exercises: { id: string; name: string; first: number; last: number; changePct: number; sessions: number }[];
  stalled: string[];
  weeklyMuscleSets: Record<string, number>;
  underVolume: string[];
}

/** `ignore`: otot yang sengaja minimal (mis. kaki pada split fokus atas) tidak dilaporkan sebagai volume rendah. */
export function summarizeMesocycle(sessions: WorkoutSession[], daysPerWeek: number, lengthWeeks = 5, ignore: string[] = []): MesoSummary {
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const span = sorted.length > 1 ? (Date.parse(sorted[sorted.length - 1].date) - Date.parse(sorted[0].date)) / (7 * DAY) : 0;
  const weeks = Math.min(lengthWeeks, Math.max(1, Math.ceil(span + 0.01)));
  const planned = weeks * daysPerWeek;

  const rirs = sorted.flatMap((s) => s.exercises.flatMap((e) => e.realizedSets.filter((x) => x.isCompleted && x.rir !== null).map((x) => x.rir as number)));
  const totalSets = sorted.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.realizedSets.filter((x) => x.isCompleted).length, 0), 0);

  const ids = new Set(sorted.flatMap((s) => s.exercises.map((e) => e.exerciseId)));
  const exercises = [...ids].flatMap((id) => {
    const ser = e1rmSeries(sorted, id);
    if (ser.length < 2) return [];
    const first = ser[0].e1rm, last = ser[ser.length - 1].e1rm;
    return [{ id, name: EXERCISE_NAMES[id] ?? id, first, last, changePct: Math.round(((last - first) / first) * 1000) / 10, sessions: ser.length }];
  }).sort((a, b) => b.changePct - a.changePct);

  const all = weeklyMuscleVolume(sorted.flatMap((s) => s.exercises.flatMap((e) => e.realizedSets.filter((x) => x.isCompleted).map(() => ({ exerciseId: e.exerciseId })))), EXERCISE_MUSCLES);
  const weeklyMuscleSets = Object.fromEntries(Object.entries(all).map(([m, v]) => [m, Math.round((v / weeks) * 10) / 10]));
  return {
    sessions: sorted.length, plannedSessions: planned, adherencePct: Math.min(100, Math.round((sorted.length / Math.max(1, planned)) * 100)), weeks,
    avgRir: rirs.length ? Math.round((rirs.reduce((a, b) => a + b, 0) / rirs.length) * 10) / 10 : null, totalSets,
    exercises, stalled: exercises.filter((e) => e.changePct <= 0).map((e) => e.name),
    weeklyMuscleSets,
    underVolume: Object.keys(MUSCLE_TARGETS).filter((m) => m !== 'front_delt' && !ignore.includes(m) && (weeklyMuscleSets[m] ?? 0) < MUSCLE_TARGETS[m].mev).map((m) => MUSCLE_LABEL[m]),
  };
}

/** Narasi offline untuk ulasan mesocycle. */
export function mesoNarrative(m: MesoSummary): { verdict: string; nextFocus: string[] } {
  const top = m.exercises[0];
  const verdict = m.sessions === 0 ? 'Belum ada sesi di siklus ini.'
    : `Siklus ${m.weeks} minggu: ${m.sessions}/${m.plannedSessions} sesi (${m.adherencePct}%).` +
      (top ? ` Kenaikan terbesar: ${top.name} (e1RM ${top.changePct >= 0 ? '+' : ''}${top.changePct}%).` : '') +
      (m.stalled.length ? ` Belum naik: ${m.stalled.join(', ')}.` : '');
  const nextFocus: string[] = [];
  if (m.adherencePct < 75) nextFocus.push('Konsistensi dulu: target jadwal yang realistis lebih penting daripada program sempurna.');
  if (m.underVolume.length) nextFocus.push(`Volume rendah di: ${m.underVolume.join(', ')}. Pertimbangkan prioritas otot atau tambah set.`);
  if (m.avgRir !== null && m.avgRir < 0.8) nextFocus.push('RIR rata-rata sangat rendah, terlalu sering sampai gagal. Sisakan 1–2 rep agar pulih.');
  if (m.stalled.length) nextFocus.push('Untuk latihan yang stagnan: cek tidur/asupan, atau ganti variasi di siklus berikutnya.');
  if (nextFocus.length === 0) nextFocus.push('Lanjutkan pola yang sama; naikkan beban saat semua set menyentuh batas atas.');
  return { verdict, nextFocus: nextFocus.slice(0, 3) };
}


// ---------- Sinyal volume (MEV/MAV) ----------
export type VolumeSignal = 'add' | 'trim';

/**
 * Logika "tidak ada junk volume":
 *  - 'add'  : set mingguan di bawah MEV DAN kamu rutin latihan (volume rendah karena program, bukan karena bolos).
 *  - 'trim' : di atas MAV tetapi tidak ada kemajuan (volume tambahan tidak menghasilkan apa-apa).
 *  - lainnya (termasuk progres bagus di dalam rentang MEV-MAV): tahan, jangan tambah.
 */
export function computeVolumeSignals(finished: WorkoutSession[], now: Date, daysPerWeek: number): Record<string, VolumeSignal> {
  const since = now.getTime() - 7 * DAY;
  const inWindow = finished.filter((s) => Date.parse(s.date) >= since).length;
  const rutin = inWindow >= Math.max(2, Math.ceil(daysPerWeek * 0.6));
  const weekly = muscleSetsInWindow(finished, now, 7);

  const progressing = (muscle: string): boolean | null => {
    let seen = false;
    for (const [id, ms] of Object.entries(EXERCISE_MUSCLES)) {
      if ((ms[muscle] ?? 0) < 1) continue;
      const ser = e1rmSeries(finished, id);
      if (ser.length < 2) continue;
      seen = true;
      if (ser[ser.length - 1].e1rm > ser[ser.length - 2].e1rm) return true;
    }
    return seen ? false : null;
  };

  const out: Record<string, VolumeSignal> = {};
  for (const [m, t] of Object.entries(MUSCLE_TARGETS)) {
    const sets = weekly[m] ?? 0;
    if (t.mev > 0 && sets < t.mev && rutin) out[m] = 'add';
    else if (sets > t.mav && progressing(m) === false) out[m] = 'trim';
  }
  return out;
}

// ---------- Ulasan mingguan ----------
export interface WeekSummary {
  sessions: number; target: number; adherencePct: number;
  sets: number; prevSets: number; setsChangePct: number | null;
  tonnage: number; prevTonnage: number; tonnageChangePct: number | null;
  avgRir: number | null;
  improved: { name: string; from: number; to: number }[];
  underVolume: string[];
}

const pctChange = (now: number, prev: number): number | null => (prev > 0 ? Math.round(((now - prev) / prev) * 100) : null);

/** 7 hari terakhir vs 7 hari sebelumnya. Tonase = beban × reps (bodyweight tidak dihitung). */
export function summarizeWeek(finished: WorkoutSession[], now: Date, daysPerWeek: number, ignore: string[] = []): WeekSummary {
  const t = now.getTime();
  const cur = finished.filter((s) => Date.parse(s.date) >= t - 7 * DAY && Date.parse(s.date) <= t);
  const prev = finished.filter((s) => Date.parse(s.date) >= t - 14 * DAY && Date.parse(s.date) < t - 7 * DAY);
  const done = (list: WorkoutSession[]) => list.flatMap((s) => s.exercises.flatMap((e) => e.realizedSets.filter((x) => x.isCompleted && x.actualReps > 0)));
  const kgSets = (list: WorkoutSession[]) => list.flatMap((s) => s.exercises.filter((e) => e.equipmentType !== 'Resistance Band').flatMap((e) => e.realizedSets.filter((x) => x.isCompleted && x.actualReps > 0)));
  const tonnage = (list: WorkoutSession[]) => Math.round(kgSets(list).reduce((a, x) => a + x.actualWeight * x.actualReps, 0));

  const rirs = done(cur).flatMap((x) => (x.rir === null ? [] : [x.rir]));
  const since = t - 7 * DAY;
  const ids = new Set(cur.flatMap((s) => s.exercises.map((e) => e.exerciseId)));
  const improved = [...ids].flatMap((id) => {
    const ser = e1rmSeries(finished, id);
    const before = ser.filter((p) => Date.parse(p.date) < since), now_ = ser.filter((p) => Date.parse(p.date) >= since);
    if (!before.length || !now_.length) return [];
    const from = Math.max(...before.map((p) => p.e1rm)), to = Math.max(...now_.map((p) => p.e1rm));
    return to > from ? [{ name: EXERCISE_NAMES[id] ?? id, from, to }] : [];
  }).sort((a, b) => (b.to - b.from) / b.from - (a.to - a.from) / a.from);

  const weekly = muscleSetsInWindow(finished, now, 7);
  const sets = done(cur).length, prevSets = done(prev).length, ton = tonnage(cur), prevTon = tonnage(prev);
  return {
    sessions: cur.length, target: daysPerWeek, adherencePct: Math.min(100, Math.round((cur.length / Math.max(1, daysPerWeek)) * 100)),
    sets, prevSets, setsChangePct: pctChange(sets, prevSets), tonnage: ton, prevTonnage: prevTon, tonnageChangePct: pctChange(ton, prevTon),
    avgRir: rirs.length ? Math.round((rirs.reduce((a, b) => a + b, 0) / rirs.length) * 10) / 10 : null,
    improved,
    underVolume: cur.length === 0 ? [] : Object.keys(MUSCLE_TARGETS).filter((m) => m !== 'front_delt' && !ignore.includes(m) && (weekly[m] ?? 0) < MUSCLE_TARGETS[m].mev).map((m) => MUSCLE_LABEL[m]),
  };
}

export function weekNarrative(w: WeekSummary): { headline: string; notes: string[] } {
  if (w.sessions === 0) return { headline: `Belum ada sesi di 7 hari terakhir (target ${w.target}).`, notes: ['Mulai dari satu sesi saja hari ini. Konsistensi mengalahkan program sempurna.'] };
  const notes: string[] = [];
  if (w.improved.length) notes.push(`Naik minggu ini: ${w.improved.slice(0, 3).map((i) => `${i.name} (e1RM ${i.from} → ${i.to} kg)`).join(', ')}.`);
  if (w.adherencePct < 67) notes.push(`Baru ${w.sessions} dari ${w.target} sesi. Jadwalkan hari latihan di kalender agar target tercapai.`);
  if (w.tonnageChangePct !== null && w.tonnageChangePct <= -20) notes.push(`Tonase turun ${Math.abs(w.tonnageChangePct)}% dari minggu lalu. Wajar bila itu minggu deload atau sesi terlewat, jika tidak, cek tidur dan asupan.`);
  if (w.tonnageChangePct !== null && w.tonnageChangePct >= 40) notes.push(`Tonase naik ${w.tonnageChangePct}%, lonjakan besar. Pantau pemulihan agar tidak kelelahan.`);
  if (w.avgRir !== null && w.avgRir < 0.8) notes.push('RIR rata-rata sangat rendah, hampir semua set sampai gagal. Sisakan 1–2 rep agar tetap pulih.');
  if (w.avgRir === null) notes.push('RIR belum diisi minggu ini. Isi supaya engine bisa mendeteksi kelelahan dengan benar.');
  if (w.underVolume.length) notes.push(`Volume di bawah minimum: ${w.underVolume.join(', ')}.`);
  if (notes.length === 0) notes.push('Minggu yang solid. Lanjutkan pola yang sama.');
  return { headline: `${w.sessions}/${w.target} sesi (${w.adherencePct}%), ${w.sets} set selesai.`, notes: notes.slice(0, 4) };
}
