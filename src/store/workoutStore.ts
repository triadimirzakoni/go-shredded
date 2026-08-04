// src/store/workoutStore.ts
import { create } from 'zustand';
import { SetLog } from '../types/database';

// 1. Definisikan apa saja yang perlu diingat aplikasinya saat kamu latihan
interface WorkoutState {
  activeWorkout: string | null; // Nama jadwal hari ini (misal: "Push Day")
  startTime: Date | null;       // Jam mulai latihan
  currentLogs: SetLog[];        // Kumpulan set yang udah diselesaikan
  restTimer: number;            // Waktu istirahat tersisa (dalam detik)
  
  // 2. Fungsi-fungsi tombol (Actions)
  startWorkout: (templateName: string) => void;
  addSetLog: (log: SetLog) => void;
  setRestTimer: (seconds: number) => void;
  tickTimer: () => void;
  finishWorkout: () => void;
}

// 3. Mesin memori-nya (Zustand Store)
export const useWorkoutStore = create<WorkoutState>((set) => ({
  activeWorkout: null,
  startTime: null,
  currentLogs: [],
  restTimer: 0,

  // Saat tombol "Mulai Latihan" dipencet
  startWorkout: (templateName) => set({ 
    activeWorkout: templateName, 
    startTime: new Date(), 
    currentLogs: [],
    restTimer: 0
  }),
  
  // Saat kamu klik "Selesai 1 Set"
  addSetLog: (log) => set((state) => ({ 
    currentLogs: [...state.currentLogs, log] 
  })),
  
  // Nyalakan alarm istirahat (misal 90 detik)
  setRestTimer: (seconds) => set({ restTimer: seconds }),
  
  // Kurangi timer tiap 1 detik (berjalan di background)
  tickTimer: () => set((state) => ({ 
    restTimer: state.restTimer > 0 ? state.restTimer - 1 : 0 
  })),
  
  // Saat kamu klik "Selesai Semua Latihan Hari Ini"
  finishWorkout: () => set({ 
    activeWorkout: null, 
    startTime: null, 
    currentLogs: [],
    restTimer: 0
  }),
}));