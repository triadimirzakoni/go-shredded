// src/types/database.ts

export interface ExerciseTemplate {
  name: string;
  targetSets: number;
  targetReps: number;
  targetWeight: number; // Dalam kg
}

export interface WorkoutTemplate {
  id?: number;
  name: string; // misal: "Push Day", "Pull Day"
  exercises: ExerciseTemplate[];
}

export interface SetLog {
  exerciseName: string;
  setNumber: number;
  reps: number;
  weight: number;
  rpe: number; // Rate of Perceived Exertion (1-10)
  isPR: boolean; // Personal Record!
}

export interface WorkoutSession {
  id?: number;
  templateName: string;
  date: Date;
  durationMinutes: number;
  totalVolume: number; // Total beban angkatan
  logs: SetLog[];
}

export interface BodyMetric {
  id?: number;
  date: Date;
  weight?: number; // Kg
  waist?: number; // Cm
  photoFront?: Blob; // Disimpan sebagai Blob untuk local storage
  photoSide?: Blob;
}