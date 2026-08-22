import { create } from 'zustand';
import { WorkoutSession } from '@/types';

interface WorkoutStore {
  currentSession: WorkoutSession | null;
  restTimer: number; // Dalam detik
  isResting: boolean;
  
  startSession: (session: WorkoutSession) => void;
  toggleSetComplete: (exerciseId: string, setId: string) => void;
  
  // 🟢 Di sini kita pastikan 'rir' masuk ke tipe datanya
  updateSetRealization: (exerciseId: string, setId: string, field: 'actualWeight' | 'actualReps' | 'rir', value: number) => void;
  
  // Timer Actions
  startRestTimer: (seconds: number) => void;
  stopRestTimer: () => void;
  tickTimer: () => void;
  adjustTimer: (seconds: number) => void;

  finishWorkout: () => void;
}

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  currentSession: null,
  restTimer: 0,
  isResting: false,

  startSession: (session) => set({ currentSession: session, restTimer: 0, isResting: false }),

  toggleSetComplete: (exerciseId, setId) => {
    set((state) => {
      if (!state.currentSession) return state;

      let justCompleted = false;

      const newExercises = state.currentSession.exercises.map(ex => {
        if (ex.exerciseId !== exerciseId) return ex;
        const newSets = ex.realizedSets.map(s => {
          if (s.id !== setId) return s;
          const willComplete = !s.isCompleted;
          if (willComplete) justCompleted = true; // Flag untuk trigger timer
          
          return {
            ...s,
            isCompleted: willComplete,
            actualWeight: willComplete && (!s.actualWeight || s.actualWeight === 0) ? ex.targetWeight : s.actualWeight,
            actualReps: willComplete && (!s.actualReps || s.actualReps === 0) ? ex.targetReps : s.actualReps,
            rir: willComplete && (s.rir === undefined) ? 2 : s.rir, // 🟢 Set Default RIR = 2 saat dicentang
          };
        });
        return { ...ex, realizedSets: newSets };
      });

      return { currentSession: { ...state.currentSession, exercises: newExercises } };
    });

    // Jalankan timer otomatis 90 detik jika set baru saja dicentang
    if (get().currentSession) {
      get().startRestTimer(90);
    }
  },

  updateSetRealization: (exerciseId, setId, field, value) => set((state) => {
    if (!state.currentSession) return state;
    const newExercises = state.currentSession.exercises.map(ex => {
      if (ex.exerciseId !== exerciseId) return ex;
      const newSets = ex.realizedSets.map(s => {
        if (s.id !== setId) return s;
        return { ...s, [field]: Math.max(0, value) };
      });
      return { ...ex, realizedSets: newSets };
    });
    return { currentSession: { ...state.currentSession, exercises: newExercises } };
  }),

  // --- TIMER LOGIC ---
  startRestTimer: (seconds) => set({ restTimer: seconds, isResting: true }),
  stopRestTimer: () => set({ restTimer: 0, isResting: false }),
  tickTimer: () => set((state) => {
    if (state.restTimer <= 1) return { restTimer: 0, isResting: false };
    return { restTimer: state.restTimer - 1 };
  }),
  adjustTimer: (seconds) => set((state) => ({ 
    restTimer: Math.max(0, state.restTimer + seconds),
    isResting: Math.max(0, state.restTimer + seconds) > 0 
  })),

  finishWorkout: () => set((state) => {
    if (!state.currentSession) return state;
    return { currentSession: { ...state.currentSession, isFinished: true }, isResting: false, restTimer: 0 };
  }),
}));