// ==========================================
// src/types/index.ts
// ==========================================

export type EquipmentType = 'Dumbbell' | 'Bodyweight' | 'Resistance Band';
export type SessionType = 'Push' | 'Pull' | 'Legs';

export interface UserProfile {
  id: string;
  name: string;
  maxDumbbellWeight: number; // Batas beban maksimal di kosan (misal: 20kg)
  hasPullupBar: boolean;
}

export interface SetRecord {
  id: string;
  setNumber: number;
  actualWeight: number;
  actualReps: number;
  isCompleted: boolean;
}

export interface ExerciseTarget {
  exerciseId: string;
  exerciseName: string;
  equipmentType: EquipmentType;
  
  // Targets untuk sesi ini
  targetWeight: number;
  targetReps: number;
  targetSets: number;
  intensityTag: string | null; // Contoh: "Tempo 3-1-1-1"

  // Realisasi saat user menekan tombol (berisi array per set)
  realizedSets: SetRecord[];
  
  // RPE (Rate of Perceived Exertion) - Skala 1-10 seberapa berat setelah set terakhir
  rpe?: number; 
}

export interface WorkoutSession {
  id: string;
  date: string; // ISO String
  routineName: string; // Misal: "Push Day"
  sessionType: SessionType;
  exercises: ExerciseTarget[];
  isFinished: boolean;
}