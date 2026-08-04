// ==========================================
// src/store/useWorkoutStore.ts
// ==========================================
import { create } from 'zustand';
import { WorkoutSession } from '@/types';

interface WorkoutStore {
  currentSession: WorkoutSession | null;
  startSession: (session: WorkoutSession) => void;
  toggleSetComplete: (exerciseId: string, setId: string) => void;
  updateSetRealization: (exerciseId: string, setId: string, field: 'actualWeight' | 'actualReps', value: number) => void;
  finishWorkout: () => void;
}

export const useWorkoutStore = create<WorkoutStore>((set) => ({
  currentSession: null,

  // Memasukkan data target hari ini ke dalam state
  startSession: (session) => set({ currentSession: session }),

  // Frictionless Input: Klik 1x langsung centang (Diasumsikan Actual = Target jika tidak diubah)
  toggleSetComplete: (exerciseId, setId) => set((state) => {
    if (!state.currentSession) return state;

    const newExercises = state.currentSession.exercises.map(ex => {
      if (ex.exerciseId !== exerciseId) return ex;

      const newSets = ex.realizedSets.map(s => {
        if (s.id !== setId) return s;
        const willComplete = !s.isCompleted;
        return {
          ...s,
          isCompleted: willComplete,
          actualWeight: willComplete && s.actualWeight === 0 ? ex.targetWeight : s.actualWeight,
          actualReps: willComplete && s.actualReps === 0 ? ex.targetReps : s.actualReps,
        };
      });

      return { ...ex, realizedSets: newSets };
    });

    return { currentSession: { ...state.currentSession, exercises: newExercises } };
  }),

  // Jika user gagal/melebihi target, mereka bisa ubah angkanya
  updateSetRealization: (exerciseId, setId, field, value) => set((state) => {
    if (!state.currentSession) return state;

    const newExercises = state.currentSession.exercises.map(ex => {
      if (ex.exerciseId !== exerciseId) return ex;

      const newSets = ex.realizedSets.map(s => {
        if (s.id !== setId) return s;
        return { ...s, [field]: Math.max(0, value) }; // Tidak boleh minus
      });

      return { ...ex, realizedSets: newSets };
    });

    return { currentSession: { ...state.currentSession, exercises: newExercises } };
  }),

  finishWorkout: () => set((state) => {
    if (!state.currentSession) return state;
    return { currentSession: { ...state.currentSession, isFinished: true } };
    // Nanti di komponen, efek isFinished = true akan men-trigger push ke Supabase & panggil AI
  }),
}));