import { create } from 'zustand';
import { restSeconds } from '@/lib/engine/training';
import { setPRs } from '@/lib/workout/analytics';
import type { PlanMeta } from '@/lib/workout/repository';
import type { ExerciseTarget, SetRecord, WorkoutSession } from '@/types';

interface WorkoutStore {
  currentSession: WorkoutSession | null;
  planMeta: PlanMeta | null;
  restTimer: number;
  isResting: boolean;

  startSession: (session: WorkoutSession) => void;
  clearSession: () => void;
  setPlanMeta: (m: PlanMeta) => void;
  toggleSetComplete: (exerciseId: string, setId: string) => void;
  updateSetRealization: (exerciseId: string, setId: string, field: 'actualWeight' | 'actualReps', value: number) => void;
  setRir: (exerciseId: string, setId: string, rir: number | null) => void;

  startRestTimer: (seconds: number) => void;
  stopRestTimer: () => void;
  tickTimer: () => void;
  adjustTimer: (seconds: number) => void;
  finishWorkout: () => void;
}

/** 1-tap ghost logging: isi dari sesi lalu bila bebannya sama, kalau tidak pakai target. */
function ghostFill(ex: ExerciseTarget, s: SetRecord): Pick<SetRecord, 'actualWeight' | 'actualReps' | 'rir'> {
  const g = s.ghost;
  const sameLoad = g && g.weight === ex.targetWeight;
  return {
    actualWeight: s.actualWeight || ex.targetWeight,
    actualReps: s.actualReps || (sameLoad ? Math.min(g!.reps, ex.repMax) : ex.targetReps),
    rir: s.rir ?? (sameLoad ? g!.rir : null), // tidak ada default palsu
  };
}

const mapSet = (st: WorkoutSession, exerciseId: string, setId: string, fn: (ex: ExerciseTarget, s: SetRecord) => SetRecord): WorkoutSession => ({
  ...st,
  exercises: st.exercises.map((ex) => ex.exerciseId !== exerciseId ? ex : {
    ...ex, realizedSets: ex.realizedSets.map((s) => (s.id === setId ? fn(ex, s) : s)),
  }),
});

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  currentSession: null,
  planMeta: null,
  restTimer: 0,
  isResting: false,

  startSession: (session) => set({ currentSession: session, restTimer: 0, isResting: false }),
  clearSession: () => set({ currentSession: null, planMeta: null, restTimer: 0, isResting: false }),
  setPlanMeta: (planMeta) => set({ planMeta }),

  toggleSetComplete: (exerciseId, setId) => {
    const st = get().currentSession;
    if (!st) return;
    const ex = st.exercises.find((e) => e.exerciseId === exerciseId);
    const target = ex?.realizedSets.find((s) => s.id === setId);
    if (!ex || !target) return;
    const willComplete = !target.isCompleted;
    const filled = ghostFill(ex, target);
    // PR: dibanding rekor historis + set lain yang sudah selesai di sesi ini (bukan set ini sendiri).
    const others = ex.realizedSets.filter((x) => x.id !== setId && x.isCompleted).map((x) => ({ weight: x.actualWeight, reps: x.actualReps }));
    const prs = willComplete ? setPRs(ex.best, others, { weight: filled.actualWeight, reps: filled.actualReps }) : null;

    set({ currentSession: mapSet(st, exerciseId, setId, (_e, s) => ({ ...s, ...(willComplete ? filled : {}), isCompleted: willComplete, prs })) });
    // Timer hanya saat set SELESAI (bug lama: ikut menyala saat uncheck).
    if (willComplete) get().startRestTimer(restSeconds(filled.rir, ex.isCompound));
    else get().stopRestTimer();
  },

  updateSetRealization: (exerciseId, setId, field, value) =>
    set((state) => state.currentSession ? { currentSession: mapSet(state.currentSession, exerciseId, setId, (_e, s) => ({ ...s, [field]: Math.max(0, value) })) } : state),

  setRir: (exerciseId, setId, rir) => {
    const st = get().currentSession;
    if (!st) return;
    const ex = st.exercises.find((e) => e.exerciseId === exerciseId);
    const s = ex?.realizedSets.find((x) => x.id === setId);
    if (!ex || !s) return;
    // Tap RIR yang sama lagi = hapus (kembali "belum diisi").
    const next = s.rir === rir ? null : rir;
    set({ currentSession: mapSet(st, exerciseId, setId, (_e, x) => ({ ...x, rir: next })) });
    if (s.isCompleted && next !== null) get().startRestTimer(restSeconds(next, ex.isCompound)); // Smart rest: sesuaikan dengan RIR asli
  },

  startRestTimer: (seconds) => set({ restTimer: seconds, isResting: true }),
  stopRestTimer: () => set({ restTimer: 0, isResting: false }),
  tickTimer: () => set((state) => (state.restTimer <= 1 ? { restTimer: 0, isResting: false } : { restTimer: state.restTimer - 1 })),
  adjustTimer: (seconds) => set((state) => {
    const t = Math.max(0, state.restTimer + seconds);
    return { restTimer: t, isResting: t > 0 };
  }),

  finishWorkout: () => set((state) => state.currentSession
    ? { currentSession: { ...state.currentSession, isFinished: true }, isResting: false, restTimer: 0 } : state),
}));
