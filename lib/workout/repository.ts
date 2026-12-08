// SATU-SATUNYA tempat yang bicara ke tabel workout. Menggantikan kode duplikat di 2 hook lama.
import type { SupabaseClient } from '@supabase/supabase-js';
import { bandLevelsFrom, defaultLoads } from '../engine/loads';
import { generateId } from '../id';
import type { Experience, Goal, Priority, Readiness, WorkoutSession } from '../../types';
import { localDateString } from './date';
import { SESSION_SELECT, formatSupabaseSession } from './mappers';
import { bestsFromSessions, computeVolumeSignals } from './analytics';
import { adjustForReadiness, attachContext, buildHistory, nextFullVariant, planSession } from './planner';
import { Choice, coreFinisher, minimalLegExercise, pickSessionType } from './rotation';
import { SplitStyle, normalizeSplitStyle } from './templates';
import { PAIN_AREAS, PainArea, Severity } from './substitutions';
import { DayRecord, TodayStatus, normalizeTrainingDays, sortDays, todayStatusFrom } from './schedule';
export type { TodayStatus } from './schedule';

// Hasil query bertingkat (SESSION_SELECT) dipaksa ke tipe eksplisit agar build tidak bergantung pada
// parser tipe select milik supabase-js. Bentuk datanya divalidasi/dipetakan oleh formatSupabaseSession.
type Rows = { data: any[] | null; error: any };
type Row = { data: any | null; error: any };

const must = <T extends { error: any }>(res: T, ctx: string): T => {
  if (res.error) throw new Error(`${ctx}: ${res.error.message ?? res.error}`);
  return res;
};

export interface PlanMeta { choice: Choice | null; weekNo: number | null; phase: string | null }

export interface LoadedProfile {
  loads: number[]; bandLevels: number[]; experience: Experience; goal: Goal; priority: Priority | null;
  daysPerWeek: number; sessionMinutes: number; hasProfile: boolean; hasInventory: boolean;
}

export async function loadLoads(sb: SupabaseClient, userId: string): Promise<LoadedProfile> {
  const [full, { data: inv }] = await Promise.all([
    sb.from('user_profiles').select('experience_level, max_dumbbell_weight, goal, priority_muscle, days_per_week, session_minutes').eq('id', userId).maybeSingle(),
    sb.from('equipment_inventory').select('kind, weight_kg, label').eq('user_id', userId).in('kind', ['dumbbell', 'band']),
  ]);
  type ProfileRow = {
    experience_level?: string | null; max_dumbbell_weight?: number | null; goal?: string | null;
    priority_muscle?: string | null; days_per_week?: number | null; session_minutes?: number | null;
  };
  let profile = full.data as ProfileRow | null;
  if (full.error) {
    // Migrasi 003 belum dijalankan (kolom baru belum ada): jangan anggap user belum punya profil.
    console.warn('user_profiles: kolom baru belum ada, jalankan supabase/003_features.sql', full.error.message);
    profile = (await sb.from('user_profiles').select('experience_level, max_dumbbell_weight').eq('id', userId).maybeSingle()).data as ProfileRow | null;
  }
  const rows = (inv ?? []) as { kind: string; weight_kg: number | string | null; label: string | null }[];
  const fromInv: number[] = rows.filter((r) => r.kind === 'dumbbell').map((r) => Number(r.weight_kg)).filter((n: number) => n > 0);
  const bandLevels = bandLevelsFrom(rows.filter((r) => r.kind === 'band').map((r) => r.label));
  const loads = fromInv.length ? [...new Set(fromInv)].sort((a, b) => a - b) : defaultLoads(profile?.max_dumbbell_weight ?? 20);
  return {
    loads, bandLevels,
    experience: (profile?.experience_level ?? 'Intermediate') as Experience,
    goal: (profile?.goal ?? 'build_muscle') as Goal,
    priority: (profile?.priority_muscle ?? null) as Priority | null,
    daysPerWeek: profile?.days_per_week ?? 3,
    sessionMinutes: profile?.session_minutes ?? 60,
    hasProfile: Boolean(profile), hasInventory: fromInv.length > 0,
  };
}

export async function fetchFinished(sb: SupabaseClient, userId: string, limit = 120): Promise<WorkoutSession[]> {
  const { data, error } = (await sb.from('workout_sessions').select(SESSION_SELECT)
    .eq('user_id', userId).eq('is_finished', true).order('date', { ascending: false }).limit(limit)) as unknown as Rows;
  if (error) throw error;
  return (data ?? []).map(formatSupabaseSession);
}

/** Area nyeri aktif (belum kedaluwarsa) pada tanggal lokal tertentu. */
export async function fetchInjuries(sb: SupabaseClient, userId: string, localDate: string): Promise<PainArea[]> {
  const { data } = await sb.from('injury_flags').select('area').eq('user_id', userId).gte('until', localDate);
  const areas = ((data ?? []) as { area: string }[]).map((r) => r.area).filter((a): a is PainArea => (PAIN_AREAS as string[]).includes(a));
  return [...new Set(areas)];
}

export async function addInjury(sb: SupabaseClient, userId: string, area: PainArea, severity: Severity, days: number, note?: string) {
  const until = localDateString(new Date(Date.now() + days * 864e5));
  must(await sb.from('injury_flags').insert({ user_id: userId, area, severity, until, note: note?.slice(0, 200) ?? null }), 'injury');
}

const daysBetween = (a: string, b: string) => Math.floor((Date.parse(b) - Date.parse(a)) / 864e5);

async function currentMesocycle(sb: SupabaseClient, userId: string, localDate: string) {
  const { data } = await sb.from('mesocycles').select('id, start_date, length_weeks').eq('user_id', userId)
    .order('start_date', { ascending: false }).limit(1).maybeSingle();
  if (data) {
    const week = Math.floor(daysBetween(data.start_date, localDate) / 7) + 1;
    if (week <= data.length_weeks) return { id: data.id as string, week, length: data.length_weeks as number };
  }
  const id = generateId();
  must(await sb.from('mesocycles').insert({ id, user_id: userId, start_date: localDate, length_weeks: 5 }), 'mesocycle');
  return { id, week: 1, length: 5 };
}

/** `pre`: profil/jadwal yang sudah dimuat pemanggil, supaya tidak diambil ulang. */
export async function loadOrCreateToday(
  sb: SupabaseClient, userId: string, now = new Date(), pre: { prof?: LoadedProfile; prefs?: SchedulePrefs } = {},
): Promise<{ session: WorkoutSession; meta: PlanMeta }> {
  const localDate = localDateString(now);

  const existing = async () => {
    const { data, error } = (await sb.from('workout_sessions').select(SESSION_SELECT)
      .eq('user_id', userId).eq('local_date', localDate).neq('status', 'skipped').maybeSingle()) as unknown as Row;
    if (error) throw error;
    return data ? formatSupabaseSession(data) : null;
  };

  // Paralel: riwayat dan sesi hari ini tidak saling menunggu (tiap request ±500 ms ke server).
  const [finished, today] = await Promise.all([fetchFinished(sb, userId), existing()]);
  const history = buildHistory(finished);
  const bests = bestsFromSessions(finished);
  let prof0 = pre.prof;
  if (today) {
    // Sesi yang belum disentuh tapi memakai alat yang tidak dimiliki (dibuat sebelum aturan alat berlaku) disusun ulang.
    if (!isTouched(today) && usesMissingEquipment(today, (prof0 ??= await loadLoads(sb, userId)))) await deleteSession(sb, today);
    else return { session: attachContext(today, history, bests), meta: { choice: null, weekNo: today.weekNo ?? null, phase: null } };
  }

  const [prof, meso, injuryAreas, rawPrefs] = await Promise.all([
    prof0 ?? loadLoads(sb, userId), currentMesocycle(sb, userId, localDate), fetchInjuries(sb, userId, localDate),
    pre.prefs ? null : fetchSchedulePrefsRaw(sb, userId),
  ]);
  const { splitStyle } = pre.prefs ?? toSchedulePrefs(rawPrefs, prof.daysPerWeek);
  const choice = pickSessionType(finished, now, prof.daysPerWeek, splitStyle);
  const upperFocus = splitStyle === 'upper_focus';
  const leg = upperFocus ? minimalLegExercise(finished, now) : null;
  const volumeSignals = computeVolumeSignals(finished, now, prof.daysPerWeek);
  if (upperFocus) for (const m of LEG_MUSCLES) delete volumeSignals[m]; // kaki sengaja minimal: jangan ditambah set
  const session = planSession({
    type: choice.type, variant: choice.type === 'Full' ? nextFullVariant(finished) : undefined, now, localDate, history, loads: prof.loads, bandLevels: prof.bandLevels, noBands: prof.bandLevels.length === 0, experience: prof.experience,
    goal: prof.goal, priority: prof.priority, sessionMinutes: prof.sessionMinutes, injuryAreas, bests,
    extra: leg ? [leg] : undefined,
    finisher: coreFinisher(finished),
    volumeSignals,
    weekNo: meso.week, mesocycleLength: meso.length, mesocycleId: meso.id, newId: generateId,
  });

  try {
    must(await sb.from('workout_sessions').insert({
      id: session.id, user_id: userId, date: session.date, local_date: localDate, routine_name: session.routineName,
      session_type: choice.type.toLowerCase(), status: 'planned', is_finished: false, mesocycle_id: meso.id, week_no: meso.week,
    }), 'session');
  } catch (e: any) {
    // Unique index one_session_per_day: tab lain sudah membuatnya -> pakai itu.
    const again = await existing();
    if (again) return { session: attachContext(again, history, bests), meta: { choice: null, weekNo: again.weekNo ?? null, phase: null } };
    throw e;
  }

  try {
    const targets = session.exercises.map((ex) => ({
      id: generateId(), session_id: session.id, exercise_id: ex.exerciseId, target_weight: ex.targetWeight,
      target_reps: ex.targetReps, target_sets: ex.targetSets, rep_min: ex.repMin, rep_max: ex.repMax,
      technique: ex.technique, decision: ex.decision ?? null,
    }));
    must(await sb.from('exercise_targets').insert(targets), 'exercise_targets');
    session.exercises.forEach((ex, i) => { ex.targetId = targets[i].id; });
    const sets = session.exercises.flatMap((ex) => ex.realizedSets.map((s) => ({
      id: s.id, target_id: ex.targetId, set_number: s.setNumber, actual_weight: 0, actual_reps: 0, rir: null, is_completed: false,
    })));
    must(await sb.from('set_records').insert(sets), 'set_records');
  } catch (e) {
    await sb.from('workout_sessions').delete().eq('id', session.id); // bersihkan sesi setengah jadi
    throw e;
  }
  return { session, meta: { choice, weekNo: meso.week, phase: null } };
}

/** Sudah ada set yang dikerjakan / diisi, atau sesi selesai: jangan pernah diubah otomatis. */
export const isTouched = (s: WorkoutSession) =>
  s.isFinished || s.exercises.some((e) => e.realizedSets.some((x) => x.isCompleted || x.actualReps > 0));

/** Sesi berisi gerakan band padahal user tidak punya band. */
export const usesMissingEquipment = (s: WorkoutSession, prof: Pick<LoadedProfile, 'bandLevels'>) =>
  prof.bandLevels.length === 0 && s.exercises.some((e) => e.equipmentType === 'Resistance Band');

/** Hapus sesi yang belum disentuh beserta target & set-nya (agar bisa dibuat ulang). */
async function deleteSession(sb: SupabaseClient, s: WorkoutSession) {
  const targetIds = s.exercises.map((e) => e.targetId!).filter(Boolean);
  if (targetIds.length) must(await sb.from('set_records').delete().in('target_id', targetIds), 'rebuild sets');
  must(await sb.from('exercise_targets').delete().eq('session_id', s.id), 'rebuild targets');
  must(await sb.from('workout_sessions').delete().eq('id', s.id), 'rebuild session');
}

/** Buat ulang sesi hari ini (mis. setelah nyeri dilaporkan) selama belum ada set yang dikerjakan. */
export async function rebuildTodayIfUntouched(sb: SupabaseClient, userId: string, now = new Date()): Promise<{ rebuilt: boolean; session: WorkoutSession }> {
  const localDate = localDateString(now);
  const { data } = (await sb.from('workout_sessions').select(SESSION_SELECT).eq('user_id', userId).eq('local_date', localDate).neq('status', 'skipped').maybeSingle()) as unknown as Row;
  if (data) {
    const s = formatSupabaseSession(data);
    if (isTouched(s)) return { rebuilt: false, session: s };
    await deleteSession(sb, s);
  }
  const { session } = await loadOrCreateToday(sb, userId, now);
  return { rebuilt: true, session };
}

/** Sesi selesai dalam mesocycle terbaru (atau yang ditentukan), untuk ulasan siklus. */
export async function fetchMesocycleReview(sb: SupabaseClient, userId: string) {
  const { data: meso } = await sb.from('mesocycles').select('id, start_date, length_weeks').eq('user_id', userId)
    .order('start_date', { ascending: false }).limit(1).maybeSingle();
  if (!meso) return null;
  const { data, error } = (await sb.from('workout_sessions').select(SESSION_SELECT)
    .eq('user_id', userId).eq('mesocycle_id', meso.id).eq('is_finished', true).order('date', { ascending: true })) as unknown as Rows;
  if (error) throw error;
  return { meso: meso as { id: string; start_date: string; length_weeks: number }, sessions: (data ?? []).map(formatSupabaseSession) };
}

/** Simpan semua set dalam SATU request (bukan N+1). Aman dipanggil berulang (autosave). */
export async function saveProgress(sb: SupabaseClient, s: WorkoutSession) {
  const rows = s.exercises.flatMap((ex) => ex.realizedSets.map((x) => ({
    id: x.id, target_id: ex.targetId, set_number: x.setNumber, actual_weight: x.actualWeight,
    actual_reps: x.actualReps, rir: x.rir, is_completed: x.isCompleted,
  })));
  if (rows.some((r) => !r.target_id)) throw new Error('targetId hilang');
  must(await sb.from('set_records').upsert(rows, { onConflict: 'id' }), 'save sets');
  if (!s.isFinished && rows.some((r) => r.is_completed)) {
    await sb.from('workout_sessions').update({ status: 'in_progress' }).eq('id', s.id).eq('status', 'planned');
  }
}

export async function finishSession(sb: SupabaseClient, s: WorkoutSession) {
  await saveProgress(sb, s);
  must(await sb.from('workout_sessions').update({ status: 'finished', is_finished: true }).eq('id', s.id), 'finish');
}

export async function applyReadiness(sb: SupabaseClient, userId: string, s: WorkoutSession, r: Readiness) {
  const { session, note } = adjustForReadiness(s, r);
  must(await sb.from('readiness_checks').insert({
    user_id: userId, session_id: s.id, sleep_hours: r.sleepHours, soreness: r.soreness, stress: r.stress,
  }), 'readiness');
  if (note) {
    for (const ex of session.exercises) {
      await sb.from('exercise_targets').update({ target_sets: ex.targetSets }).eq('id', ex.targetId!);
    }
    const kept = new Set(session.exercises.flatMap((e) => e.realizedSets.map((x) => x.id)));
    const removed = s.exercises.flatMap((e) => e.realizedSets.map((x) => x.id)).filter((id) => !kept.has(id));
    if (removed.length) must(await sb.from('set_records').delete().in('id', removed), 'trim sets');
  }
  return { session, note };
}

// ================= Jadwal (005) =================

const LEG_MUSCLES = ['quads', 'hamstrings', 'glutes'];

export interface SchedulePrefs { days: number[]; splitStyle: SplitStyle }

export type SchedulePrefsRaw = { training_days?: unknown; split_style?: unknown } | null;

/** Baris mentah; null bila kolom belum ada (005 belum dijalankan). Bisa diambil paralel dengan loadLoads. */
export async function fetchSchedulePrefsRaw(sb: SupabaseClient, userId: string): Promise<SchedulePrefsRaw> {
  const { data, error } = await sb.from('user_profiles').select('training_days, split_style').eq('id', userId).maybeSingle();
  if (error) console.warn('user_profiles.training_days/split_style belum ada, jalankan supabase/005_schedule.sql', error.message);
  return data as SchedulePrefsRaw;
}

/** Hari latihan + gaya split; jatuh ke bawaan dari days_per_week bila kosong. */
export const toSchedulePrefs = (row: SchedulePrefsRaw, daysPerWeek: number): SchedulePrefs => ({
  days: normalizeTrainingDays(row?.training_days, daysPerWeek), splitStyle: normalizeSplitStyle(row?.split_style),
});

export async function loadSchedulePrefs(sb: SupabaseClient, userId: string, daysPerWeek: number): Promise<SchedulePrefs> {
  return toSchedulePrefs(await fetchSchedulePrefsRaw(sb, userId), daysPerWeek);
}

export async function saveSchedulePrefs(sb: SupabaseClient, userId: string, prefs: SchedulePrefs) {
  const clean = sortDays([...new Set(prefs.days)]);
  must(await sb.from('user_profiles').update({ training_days: clean, days_per_week: clean.length, split_style: prefs.splitStyle }).eq('id', userId), 'jadwal');
}

/** Status sesi per tanggal (termasuk yang dilewati) sejak `fromDate`, untuk strip minggu & streak. */
export async function fetchDayRecords(sb: SupabaseClient, userId: string, fromDate: string): Promise<DayRecord[]> {
  const { data, error } = await sb.from('workout_sessions').select('local_date, status, is_finished')
    .eq('user_id', userId).gte('local_date', fromDate);
  if (error) throw error;
  return ((data ?? []) as { local_date: string; status: string | null; is_finished: boolean | null }[])
    .map((r) => ({ localDate: r.local_date, finished: Boolean(r.is_finished), skipped: r.status === 'skipped' }));
}


/** Tanpa membuat apa pun: hari ini sudah ada sesi, sudah dilewati, hari istirahat, atau waktunya latihan. */
export async function todayStatus(sb: SupabaseClient, userId: string, trainingDays: number[], now = new Date()): Promise<TodayStatus> {
  return todayStatusFrom(await fetchDayRecords(sb, userId, localDateString(now)), trainingDays, now);
}

/** Lewati sesi hari ini. Hanya untuk sesi yang belum ada set selesai (dipanggil dari lobby). */
export async function skipSession(sb: SupabaseClient, sessionId: string) {
  must(await sb.from('workout_sessions').update({ status: 'skipped' }).eq('id', sessionId).eq('is_finished', false), 'skip');
}
