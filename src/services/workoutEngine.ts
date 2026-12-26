import type {
  RoutineDay,
  WorkoutCardioLog,
  WorkoutExerciseLog,
  ExerciseDefinition,
} from '../types';

export interface PreviousExerciseRef {
  date: string;
  bestWeightKg: number;
  bestReps: number;
}

export interface LastPerformanceLookup {
  date: string;
  bestWeightKg: number;
  bestReps: number;
  sets: Array<{ reps: number; weightKg: number }>;
}

/**
 * Formats an elapsed or remaining duration in seconds as MM:SS or HH:MM:SS.
 */
export function formatWorkoutTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renumbers working sets sequentially (1, 2, 3...) while keeping warmup sets at 0.
 */
export function renumberSets(sets: WorkoutExerciseLog['sets']): WorkoutExerciseLog['sets'] {
  let workingCounter = 1;
  return sets.map((s) => ({
    ...s,
    setNumber: s.isWarmup ? 0 : workingCounter++,
  }));
}

/**
 * Computes suggested warmup weight (~50% of working weight rounded to nearest 2 kg, min 2 kg).
 */
export function calculateWarmupWeight(refWeightKg?: number): number {
  if (!refWeightKg || refWeightKg <= 0) return 10;
  return Math.max(2, Math.round((refWeightKg * 0.5) / 2) * 2);
}

/**
 * Sums total tonnage (weightKg * reps) across all completed sets in the workout.
 */
export function calculateWorkoutVolume(exercises: WorkoutExerciseLog[]): number {
  return exercises.reduce((totalEx, ex) => {
    const exVolume = ex.sets
      .filter((s) => s.completed)
      .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
    return totalEx + exVolume;
  }, 0);
}

/**
 * Strips legacy Portuguese "Treino A - " prefixes from routine day titles for compact display.
 */
export function cleanRoutineDayTitle(name: string): string {
  return name.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || name;
}

/**
 * Hydrates initial exercise logs for an active workout from the routine config and prior history.
 */
export function buildInitialExerciseLogs(
  routineDay: RoutineDay,
  catalog: ExerciseDefinition[],
  getLastPerf: (exerciseId: string) => LastPerformanceLookup | null
): WorkoutExerciseLog[] {
  return routineDay.exercises.map((cfg) => {
    const def = catalog.find((e) => e.id === cfg.exerciseId);
    const lastPerf = getLastPerf(cfg.exerciseId);
    const targetSetsCount = cfg.targetSets || 3;

    const sets = Array.from({ length: targetSetsCount }, (_, i) => {
      const prevSet = lastPerf?.sets[i] || lastPerf?.sets[lastPerf.sets.length - 1];
      return {
        setNumber: i + 1,
        reps: prevSet ? prevSet.reps : cfg.targetReps || 10,
        weightKg: prevSet ? prevSet.weightKg : (cfg.targetWeightKg ?? 20),
        completed: false,
      };
    });

    return {
      exerciseId: cfg.exerciseId,
      exerciseName: cfg.customName || def?.name || 'Exercício',
      primaryMuscles: def?.primaryMuscles || ['chest'],
      sets,
      ...(cfg.coachNote?.trim() ? { coachNote: cfg.coachNote.trim() } : {}),
    };
  });
}

/**
 * Hydrates initial cardio logs from the routine day configuration.
 */
export function buildInitialCardioLogs(routineDay: RoutineDay): WorkoutCardioLog[] {
  return routineDay.cardios.map((c) => ({
    cardioId: c.cardioId,
    name: c.name,
    durationMinutes: c.durationMinutes || 15,
    intensity: c.intensity || 'moderado',
    completed: false,
  }));
}

/**
 * Builds a fresh WorkoutExerciseLog when the user adds or replaces an exercise mid-workout.
 */
export function buildExerciseLogFromDefinition(
  def: ExerciseDefinition,
  lastPerf: LastPerformanceLookup | null
): WorkoutExerciseLog {
  const targetSetsCount = def.defaultSets || 3;
  const targetReps = def.defaultReps || 10;

  const sets = Array.from({ length: targetSetsCount }, (_, i) => {
    const prevSet = lastPerf?.sets[i] || lastPerf?.sets[lastPerf.sets.length - 1];
    return {
      setNumber: i + 1,
      reps: prevSet ? prevSet.reps : targetReps,
      weightKg: prevSet ? prevSet.weightKg : 20,
      completed: false,
    };
  });

  return {
    exerciseId: def.id,
    exerciseName: def.name,
    primaryMuscles: def.primaryMuscles,
    sets,
  };
}

/**
 * Detects whether the exercise list in the active session differs structurally
 * (added, replaced, removed, or reordered) from the original RoutineDay.
 */
export function hasRoutineExercisesChanged(
  routineDay: RoutineDay,
  currentExercises: WorkoutExerciseLog[]
): boolean {
  if (routineDay.exercises.length !== currentExercises.length) return true;
  for (let i = 0; i < routineDay.exercises.length; i++) {
    if (routineDay.exercises[i].exerciseId !== currentExercises[i].exerciseId) {
      return true;
    }
  }
  return false;
}

/**
 * Formats rest duration for compact exercise pills (e.g. "60s", "1min 30s", "2min").
 */
export function formatRestPillLabel(seconds: number, offLabel: string): string {
  if (seconds <= 0) return offLabel;
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}min ${rem}s` : `${mins}min`;
}

/**
 * Sums completed tonnage (weightKg * reps) for a single exercise.
 */
export function calculateExerciseVolume(exercise: WorkoutExerciseLog): number {
  return exercise.sets
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
}

export interface ProgressiveOverloadHint {
  weightKg: number;
  reps: number;
  deltaLabel: string;
}

/**
 * Computes a deterministic offline progressive-overload target from the previous best set.
 */
export function computeProgressiveOverloadHint(
  prevRef: PreviousExerciseRef | null | undefined
): ProgressiveOverloadHint | null {
  if (!prevRef || prevRef.bestWeightKg <= 0 || prevRef.bestReps <= 0) return null;
  if (prevRef.bestReps >= 10) {
    return {
      weightKg: Math.round((prevRef.bestWeightKg + 2.5) * 10) / 10,
      reps: prevRef.bestReps,
      deltaLabel: '+2.5 kg',
    };
  }
  return {
    weightKg: prevRef.bestWeightKg,
    reps: prevRef.bestReps + 1,
    deltaLabel: '+1 rep',
  };
}

export interface BarbellPlateBreakdown {
  barWeightKg: number;
  perSide: number[];
  exactTotalKg: number;
  remainderKg: number;
}

const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

/**
 * Breaks down a target barbell weight into standard metric plates per side.
 */
export function calculateBarbellPlates(
  targetWeightKg: number,
  barWeightKg: number = 20
): BarbellPlateBreakdown {
  const safeBar = Math.max(0, barWeightKg);
  if (targetWeightKg <= safeBar) {
    return {
      barWeightKg: safeBar,
      perSide: [],
      exactTotalKg: safeBar,
      remainderKg: 0,
    };
  }

  let remainingPerSide = (targetWeightKg - safeBar) / 2;
  const perSide: number[] = [];

  for (const plate of STANDARD_PLATES_KG) {
    while (remainingPerSide + 1e-6 >= plate) {
      perSide.push(plate);
      remainingPerSide = Math.round((remainingPerSide - plate) * 100) / 100;
    }
  }

  const platesTotal = perSide.reduce((sum, p) => sum + p, 0) * 2;
  const exactTotalKg = Math.round((safeBar + platesTotal) * 100) / 100;
  const remainderKg = Math.max(0, Math.round((targetWeightKg - exactTotalKg) * 100) / 100);

  return {
    barWeightKg: safeBar,
    perSide,
    exactTotalKg,
    remainderKg,
  };
}

/**
 * Applies the active workout's modified exercise list back onto a RoutineDay,
 * preserving existing rest timers for exercises that remained in the routine.
 */
export function applySessionExercisesToRoutineDay(
  routineDay: RoutineDay,
  currentExercises: WorkoutExerciseLog[],
  restOverrides?: Record<string, number>
): RoutineDay {
  const existingById = new Map(routineDay.exercises.map((cfg) => [cfg.exerciseId, cfg]));

  return {
    ...routineDay,
    exercises: currentExercises.map((ex) => {
      const existing = existingById.get(ex.exerciseId);
      const workingSets = ex.sets.filter((s) => !s.isWarmup);
      const setsToUse = workingSets.length > 0 ? workingSets : ex.sets;
      const firstSet = setsToUse[0];
      const overrideRest = restOverrides?.[ex.exerciseId];

      return {
        exerciseId: ex.exerciseId,
        customName: existing?.customName,
        targetSets: setsToUse.length || 3,
        targetReps: firstSet?.reps || existing?.targetReps || 10,
        targetWeightKg: firstSet?.weightKg ?? existing?.targetWeightKg,
        restSeconds: overrideRest !== undefined ? overrideRest : existing?.restSeconds,
        sets: setsToUse.map((s, idx) => ({
          setNumber: idx + 1,
          weightKg: s.weightKg,
          reps: s.reps,
        })),
      };
    }),
  };
}
