// Data yang dipakai banyak halaman, diambil sekali lalu dibagi (lihat lib/cache.ts).
// Server Supabase jauh (±500 ms per request), jadi tiap request yang dihemat terasa.
import { supabase } from '../supabase';
import { invalidate, memo } from '../cache';
import { localDateString } from './date';
import { fetchDayRecords, fetchSchedulePrefsRaw, loadLoads, LoadedProfile, SchedulePrefs, toSchedulePrefs } from './repository';
import { mondayOf, type DayRecord } from './schedule';

/** User dari sesi yang tersimpan di perangkat (tanpa request ke server, kecuali token perlu diperbarui). */
export async function currentUser(): Promise<{ id: string } | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export interface ProfileBundle { prof: LoadedProfile; prefs: SchedulePrefs }

/** Profil + inventori + jadwal dalam satu putaran paralel. */
export const profileBundle = (userId: string): Promise<ProfileBundle> => memo(`profile:${userId}`, async () => {
  const [prof, raw] = await Promise.all([loadLoads(supabase, userId), fetchSchedulePrefsRaw(supabase, userId)]);
  return { prof, prefs: toSchedulePrefs(raw, prof.daysPerWeek) };
});

/** Status sesi per tanggal ±6 bulan terakhir (strip minggu, streak, status hari ini). */
export const dayRecords = (userId: string): Promise<DayRecord[]> => memo(`days:${userId}`, () => {
  const from = new Date(mondayOf(new Date()).getTime() - 26 * 7 * 864e5);
  return fetchDayRecords(supabase, userId, localDateString(from));
});

export const invalidateProfile = () => invalidate('profile:');
export const invalidateDays = () => invalidate('days:');
