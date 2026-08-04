import { calculateNextSessionTarget } from '@/lib/progression';
import { EquipmentType, ExerciseTarget, SessionType, SetRecord, WorkoutSession } from '@/types';
import { generateId } from '@/lib/id';

interface SessionTemplateExercise {
  exerciseId: string;
  exerciseName: string;
  equipmentType: EquipmentType;
  targetWeight: number;
  targetReps: number;
  targetSets: number;
  intensityTag: string | null;
}

const SESSION_TEMPLATES: Record<Exclude<SessionType, 'FullBody'>, SessionTemplateExercise[]> = {
  Push: [
    {
      exerciseId: 'a1111111-1111-1111-1111-111111111111',
      exerciseName: 'Dumbbell Floor Press',
      equipmentType: 'Dumbbell',
      targetWeight: 18,
      targetReps: 8,
      targetSets: 4,
      intensityTag: null,
    },
    {
      exerciseId: 'a2222222-2222-2222-2222-222222222222',
      exerciseName: 'One-Arm Shoulder Press',
      equipmentType: 'Dumbbell',
      targetWeight: 12,
      targetReps: 10,
      targetSets: 3,
      intensityTag: null,
    },
    {
      exerciseId: 'a3333333-3333-3333-3333-333333333333',
      exerciseName: 'Incline Push-up',
      equipmentType: 'Bodyweight',
      targetWeight: 0,
      targetReps: 12,
      targetSets: 3,
      intensityTag: null,
    },
    {
      exerciseId: 'a4444444-4444-4444-4444-444444444444',
      exerciseName: 'Resistance Band Tricep Extension',
      equipmentType: 'Resistance Band',
      targetWeight: 0,
      targetReps: 15,
      targetSets: 3,
      intensityTag: null,
    },
  ],
  Pull: [
    {
      exerciseId: 'b1111111-1111-1111-1111-111111111111',
      exerciseName: 'Pull-up / Band Assisted Pull-up',
      equipmentType: 'Bodyweight',
      targetWeight: 0,
      targetReps: 6,
      targetSets: 4,
      intensityTag: null,
    },
    {
      exerciseId: 'b2222222-2222-2222-2222-222222222222',
      exerciseName: 'One-Arm Dumbbell Row',
      equipmentType: 'Dumbbell',
      targetWeight: 18,
      targetReps: 8,
      targetSets: 4,
      intensityTag: null,
    },
    {
      exerciseId: 'b3333333-3333-3333-3333-333333333333',
      exerciseName: 'Resistance Band Face Pull',
      equipmentType: 'Resistance Band',
      targetWeight: 0,
      targetReps: 15,
      targetSets: 3,
      intensityTag: null,
    },
    {
      exerciseId: 'b4444444-4444-4444-4444-444444444444',
      exerciseName: 'Dumbbell Curl',
      equipmentType: 'Dumbbell',
      targetWeight: 12,
      targetReps: 10,
      targetSets: 3,
      intensityTag: null,
    },
  ],
  Legs: [
    {
      exerciseId: 'c1111111-1111-1111-1111-111111111111',
      exerciseName: 'Goblet Squat',
      equipmentType: 'Dumbbell',
      targetWeight: 22,
      targetReps: 8,
      targetSets: 4,
      intensityTag: null,
    },
    {
      exerciseId: 'c2222222-2222-2222-2222-222222222222',
      exerciseName: 'Bulgarian Split Squat',
      equipmentType: 'Dumbbell',
      targetWeight: 12,
      targetReps: 8,
      targetSets: 3,
      intensityTag: null,
    },
    {
      exerciseId: 'c3333333-3333-3333-3333-333333333333',
      exerciseName: 'Romanian Deadlift',
      equipmentType: 'Dumbbell',
      targetWeight: 20,
      targetReps: 8,
      targetSets: 3,
      intensityTag: null,
    },
    {
      exerciseId: 'c4444444-4444-4444-4444-444444444444',
      exerciseName: 'Glute Bridge',
      equipmentType: 'Bodyweight',
      targetWeight: 0,
      targetReps: 15,
      targetSets: 3,
      intensityTag: null,
    },
  ],
};

export function getRoutineName(sessionType: SessionType): string {
  return `${sessionType} Day`;
}

export function getSessionTypeFromRoutineName(name: string): SessionType {
  const lower = name.toLowerCase();
  if (lower.includes('push')) return 'Push';
  if (lower.includes('pull')) return 'Pull';
  if (lower.includes('leg')) return 'Legs';
  return 'Push';
}

export function getNextSessionType(currentType?: SessionType): SessionType {
  if (currentType === 'Push') return 'Pull';
  if (currentType === 'Pull') return 'Legs';
  if (currentType === 'Legs') return 'Push';
  return 'Push';
}

export function getRecoveryDaysForSession(session: WorkoutSession): number {
  const totalSets = session.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
  const completedSets = session.exercises.reduce(
    (sum, ex) => sum + ex.realizedSets.filter((s) => s.isCompleted).length,
    0
  );

  const avgRepsRatio = session.exercises.reduce((sum, ex) => {
    const completed = ex.realizedSets.filter((s) => s.isCompleted);
    if (!completed.length) return sum + 0;
    const avgReps = completed.reduce((acc, s) => acc + s.actualReps, 0) / completed.length;
    return sum + Math.min(1, avgReps / ex.targetReps);
  }, 0) / session.exercises.length;

  const needsDeload = session.exercises.some((ex) => {
    const next = calculateNextSessionTarget(ex, 20);
    return (next.targetWeight ?? ex.targetWeight) < ex.targetWeight;
  });

  if (needsDeload || completedSets / Math.max(1, totalSets) < 0.75 || avgRepsRatio < 0.85) {
    return 2;
  }

  return 1;
}

export function formatSupabaseSession(sessionData: any): WorkoutSession {
  return {
    id: sessionData.id,
    date: sessionData.date,
    routineName: sessionData.routine_name,
    sessionType: getSessionTypeFromRoutineName(sessionData.routine_name),
    exercises: sessionData.exercise_targets.map((et: any) => ({
      exerciseId: et.exercises.id,
      exerciseName: et.exercises.name,
      equipmentType: et.exercises.equipment_type,
      targetWeight: et.target_weight,
      targetReps: et.target_reps,
      targetSets: et.target_sets,
      intensityTag: et.intensity_tag,
      realizedSets: et.set_records
        .sort((a: any, b: any) => a.set_number - b.set_number)
        .map((sr: any) => ({
          id: sr.id,
          setNumber: sr.set_number,
          actualWeight: sr.actual_weight,
          actualReps: sr.actual_reps,
          isCompleted: Boolean(sr.is_completed),
        })),
    })),
    isFinished: sessionData.is_finished,
  } as WorkoutSession;
}

export function buildWorkoutSession(sessionType: SessionType, date: string, previousSession?: WorkoutSession): WorkoutSession {
  const previousExercisesById = previousSession
    ? Object.fromEntries(previousSession.exercises.map((ex) => [ex.exerciseId, ex]))
    : {} as Record<string, ExerciseTarget>;

  const exercises: ExerciseTarget[] = SESSION_TEMPLATES[sessionType].map((source) => {
    const previousExercise = previousExercisesById[source.exerciseId];
    const nextTargets = previousExercise
      ? calculateNextSessionTarget(previousExercise, 20)
      : {
          targetWeight: source.targetWeight,
          targetReps: source.targetReps,
          targetSets: source.targetSets,
          intensityTag: source.intensityTag,
        };

    const targetWeight = nextTargets.targetWeight ?? source.targetWeight;
    const targetReps = nextTargets.targetReps ?? source.targetReps;
    const targetSets = nextTargets.targetSets ?? source.targetSets;
    const intensityTag = nextTargets.intensityTag ?? source.intensityTag ?? null;

    return {
      exerciseId: source.exerciseId,
      exerciseName: source.exerciseName,
      equipmentType: source.equipmentType,
      targetWeight,
      targetReps,
      targetSets,
      intensityTag,
      realizedSets: Array.from({ length: targetSets }, (_, index) => ({
        id: generateId(),
        setNumber: index + 1,
        actualWeight: targetWeight,
        actualReps: targetReps,
        isCompleted: false,
      })),
    };
  });

  return {
    id: generateId(),
    date,
    routineName: getRoutineName(sessionType),
    sessionType,
    exercises,
    isFinished: false,
  };
}
