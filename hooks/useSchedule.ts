import { useCallback, useEffect, useState } from 'react';
import { currentUser, dayRecords, invalidateDays, invalidateProfile, profileBundle } from '@/lib/workout/clientData';
import type { SplitStyle } from '@/lib/workout/templates';
import type { DayRecord } from '@/lib/workout/schedule';

export interface ScheduleState {
  days: number[]; splitStyle: SplitStyle; records: DayRecord[]; sessionMinutes: number; loaded: boolean;
}

/** Hari latihan + riwayat ±6 bulan (strip minggu ini dan streak). Memakai data bersama, bukan request baru. */
export function useSchedule() {
  const [state, setState] = useState<ScheduleState>({ days: [], splitStyle: 'standard', records: [], sessionMinutes: 60, loaded: false });

  /** `fresh`: buang cache dulu (setelah menyimpan jadwal, melewati, atau menyelesaikan sesi). */
  const reload = useCallback(async (fresh = false) => {
    try {
      if (fresh) { invalidateProfile(); invalidateDays(); }
      const user = await currentUser();
      if (!user) return;
      const [{ prof, prefs }, records] = await Promise.all([profileBundle(user.id), dayRecords(user.id)]);
      setState({ days: prefs.days, splitStyle: prefs.splitStyle, records, sessionMinutes: prof.sessionMinutes, loaded: true });
    } catch (e) {
      console.error('Gagal memuat jadwal', e);
      setState((s) => ({ ...s, loaded: true }));
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { ...state, reload };
}
