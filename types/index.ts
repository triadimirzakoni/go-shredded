export type EquipmentType = 'Dumbbell' | 'Bodyweight' | 'Resistance Band';
export type SessionType = 'Push' | 'Pull' | 'Legs';

export interface UserProfile {
  id: string;
  experienceLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  bodyWeight: number;
  maxDumbbellWeight: number;
  hasPullupBar: boolean;
}

export interface SetRecord {
  id: string;
  setNumber: number;
  actualWeight: number;
  actualReps: number;
  rir?: number; // 🟢 FIX: Tambahkan tanda '?' agar opsional saat sesi baru dibuat
  isCompleted: boolean;
  isPR?: boolean; 
}

export interface ExerciseTarget {
  exerciseId: string;
  exerciseName: string;
  equipmentType: EquipmentType;
  targetWeight: number;
  targetReps: number;
  targetRepsMin?: number;
  targetSets: number;
  intensityTag: string | null;
  realizedSets: SetRecord[];
}

export interface WorkoutSession {
  id: string;
  date: string;
  routineName: string;
  sessionType: SessionType;
  exercises: ExerciseTarget[];
  isFinished: boolean;
  
  aiScore?: number;
  recoveryHoursNeeded?: number;
  aiHighlights?: string[];
  aiFeedback?: string;
}