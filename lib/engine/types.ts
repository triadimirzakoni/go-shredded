// Tipe inti Progression Engine. Murni TypeScript, tanpa dependensi React/Supabase.
export type Equipment = 'dumbbell' | 'barbell' | 'bodyweight' | 'band';
export type Technique = 'slow_eccentric' | 'pause' | 'drop_set';

// Urutan "tangga" kesulitan saat beban tidak bisa naik (alat terbatas).
export const TECHNIQUE_LADDER: Technique[] = ['slow_eccentric', 'pause', 'drop_set'];

export interface SetLog {
  weight: number;
  reps: number;
  rir: number | null; // null = user tidak mengisi. JANGAN diisi default palsu.
  completed: boolean;
}

export interface SessionLog {
  date: string;
  targetWeight: number;
  targetReps: number;
  targetSets: number;
  technique: Technique | null;
  sets: SetLog[];
}

export interface ExercisePlan {
  equipment: Equipment;
  repMin: number;
  repMax: number;
  isCompound: boolean;
  startWeight?: number;
  startSets?: number;
  maxJumpPct?: number; // lompatan beban maksimum yang masih dianggap wajar
}

export type Action =
  | 'start'
  | 'maintain'
  | 'increase_weight'
  | 'add_technique'
  | 'advance_variation'
  | 'micro_deload';

export type ReasonCode =
  | 'first_session'
  | 'incomplete_session'
  | 'double_progression_not_met'
  | 'top_of_range_load_up'
  | 'top_of_range_technique'
  | 'top_of_range_no_heavier_load'
  | 'below_floor_first_time'
  | 'below_floor_repeated'
  | 'plateau'
  | 'fatigue';

export interface Decision {
  action: Action;
  reason: ReasonCode;
  targetWeight: number;
  targetReps: number;
  targetSets: number;
  technique: Technique | null;
  // Fakta mentah untuk dibaca AI Explainer (AI hanya menjelaskan, tidak memutuskan).
  facts: Record<string, number | string | number[] | null>;
}
