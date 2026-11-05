import type { Decision, Technique } from '../lib/engine/types';
import type { Best } from '../lib/engine/training';

export type EquipmentType = 'Dumbbell' | 'Bodyweight' | 'Resistance Band';
export type SessionType = 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower' | 'Full';

export type Goal = 'build_muscle' | 'recomp' | 'strength';
export type Priority = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs';
export type Experience = 'Beginner' | 'Intermediate' | 'Advanced';

export interface UserProfile {
  id: string;
  experienceLevel: Experience;
  bodyWeight: number;
  goal: Goal;
  priority: Priority | null;
  daysPerWeek: number;
  sessionMinutes: number;
}

export interface PRFlags { weight: boolean; rep: boolean; volume: boolean }

export interface Ghost { weight: number; reps: number; rir: number | null }

export interface SetRecord {
  id: string;
  setNumber: number;
  actualWeight: number;
  actualReps: number;
  rir: number | null; // null = belum diisi (tidak ada default palsu)
  isCompleted: boolean;
  ghost?: Ghost | null; // performa set yang sama di sesi lalu
  prs?: PRFlags | null; // rekor yang dipecahkan set ini
}

export interface ExerciseTarget {
  targetId?: string; // exercise_targets.id
  exerciseId: string;
  exerciseName: string;
  equipmentType: EquipmentType;
  isCompound: boolean;
  repMin: number;
  repMax: number;
  targetWeight: number;
  targetReps: number;
  targetSets: number;
  technique: Technique | null;
  decision?: Decision | null; // keputusan engine, dibaca UI & AI Explainer
  cue?: string;
  best?: (Best & { sessions: number }) | null; // rekor historis, untuk deteksi PR
  realizedSets: SetRecord[];
}

export interface WorkoutSession {
  id: string;
  date: string;
  localDate: string;
  routineName: string;
  sessionType: SessionType;
  exercises: ExerciseTarget[];
  isFinished: boolean;
  mesocycleId?: string | null;
  weekNo?: number | null;
  aiScore?: number;
  recoveryHoursNeeded?: number;
  aiHighlights?: string[];
  aiFeedback?: string;
}

export interface Readiness { sleepHours: number; soreness: number; stress: number }

export interface BodyMetric {
  date: string;
  body_weight: number | null;
  waist: number | null;
  chest: number | null;
  arm: number | null;
  photo_url: string | null;
}
