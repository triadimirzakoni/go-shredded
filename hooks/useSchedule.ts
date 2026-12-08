import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { localDateString } from '@/lib/workout/date';
import { fetchDayRecords, loadLoads, loadSchedulePrefs } from '@/lib/workout/repository';
import type { SplitStyle } from '@/lib/workout/templates';
import { mondayOf, type DayRecord } from '@/lib/workout/schedule';

export interface ScheduleState {
  days: number[]; splitStyle: SplitStyle; records: DayRecord[]; sessionMinutes: number; loaded: boolean;
}

/** Hari latihan + riwayat ±6 bulan (cukup untuk strip minggu ini dan streak). */
export function useSchedule() {
  const [state, setState] = useState<ScheduleState>({ days: [], splitStyle: 'standard', records: [], sessionMinutes: 60, loaded: false });

  const reload = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const prof = await loadLoads(supabase, user.id);
      const from = new Date(mondayOf(new Date()).getTime() - 26 * 7 * 864e5);
      const [{ days, splitStyle }, records] = await Promise.all([
        loadSchedulePrefs(supabase, user.id, prof.daysPerWeek),
        fetchDayRecords(supabase, user.id, localDateString(from)),
      ]);
      setState({ days, splitStyle, records, sessionMinutes: prof.sessionMinutes, loaded: true });
    } catch (e) {
      console.error('Gagal memuat jadwal', e);
      setState((s) => ({ ...s, loaded: true }));
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { ...state, reload };
}
