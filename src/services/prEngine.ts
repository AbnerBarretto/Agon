import type { WorkoutExerciseLog, WorkoutSession } from '../types';

export type PRReason = 'weight' | '1rm' | 'volume';

export interface ExercisePRRecord {
  bestWeightKg: number;
  bestEstimated1RM: number;
  bestSetVolumeKg: number;
}

export interface SetPRDetection {
  isPR: boolean;
  reasons: PRReason[];
  estimated1RM: number;
}

export interface SessionExercisePR {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  estimated1RM: number;
  reasons: PRReason[];
}

function normalizeNameKey(name: string): string {
  return `name:${name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()}`;
}

function mergeRecord(
  map: Record<string, ExercisePRRecord>,
  key: string,
  weightKg: number,
  est1RM: number,
  setVolume: number
): void {
  const current = map[key];
  if (!current) {
    map[key] = {
      bestWeightKg: weightKg,
      bestEstimated1RM: est1RM,
      bestSetVolumeKg: setVolume,
    };
  } else {
    if (weightKg > current.bestWeightKg) current.bestWeightKg = weightKg;
    if (est1RM > current.bestEstimated1RM) current.bestEstimated1RM = est1RM;
    if (setVolume > current.bestSetVolumeKg) current.bestSetVolumeKg = setVolume;
  }
}

/**
 * Looks up a historical PR baseline by exerciseId first, falling back to normalized exerciseName
 * so PRs carry over across different routines and imported workouts.
 */
export function lookupHistoricalPR(
  historicalPRs: Record<string, ExercisePRRecord>,
  exerciseId: string,
  exerciseName?: string
): ExercisePRRecord | undefined {
  if (historicalPRs[exerciseId]) return historicalPRs[exerciseId];
  if (exerciseName) return historicalPRs[normalizeNameKey(exerciseName)];
  return undefined;
}

/**
 * Estimates 1-Rep Max using the Epley formula: weight * (1 + reps / 30).
 * Returns weight directly for single-rep sets and 0 for invalid inputs.
 */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Computes all-time Personal Record baselines per exercise from historical sessions,
 * indexed by both exerciseId and normalized exerciseName.
 * Ignores warmup sets, incomplete sets, and zero-weight/rep entries.
 */
export function computeHistoricalPRs(
  sessions: WorkoutSession[]
): Record<string, ExercisePRRecord> {
  const map: Record<string, ExercisePRRecord> = {};

  for (const session of sessions) {
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        if (!set.completed || set.isWarmup || set.weightKg <= 0 || set.reps <= 0) continue;

        const est1RM = estimateOneRepMax(set.weightKg, set.reps);
        const setVolume = set.weightKg * set.reps;

        mergeRecord(map, ex.exerciseId, set.weightKg, est1RM, setVolume);
        if (ex.exerciseName) {
          mergeRecord(map, normalizeNameKey(ex.exerciseName), set.weightKg, est1RM, setVolume);
        }
      }
    }
  }

  return map;
}

/**
 * Checks whether a single completed working set beats the user's historical PR.
 * If no prior history exists for this exercise, a valid completed working set establishes the first PR.
 */
export function detectSetPR(
  weightKg: number,
  reps: number,
  isWarmup: boolean | undefined,
  historical: ExercisePRRecord | undefined
): SetPRDetection {
  const estimated1RM = estimateOneRepMax(weightKg, reps);
  if (isWarmup || weightKg <= 0 || reps <= 0) {
    return { isPR: false, reasons: [], estimated1RM };
  }

  if (!historical) {
    return { isPR: true, reasons: ['weight', '1rm', 'volume'], estimated1RM };
  }

  const reasons: PRReason[] = [];
  if (weightKg > historical.bestWeightKg) reasons.push('weight');
  if (estimated1RM > historical.bestEstimated1RM) reasons.push('1rm');
  if (weightKg * reps > historical.bestSetVolumeKg) reasons.push('volume');

  return {
    isPR: reasons.length > 0,
    reasons,
    estimated1RM,
  };
}

/**
 * Returns the index of the single highest completed working set that beats the historical PR
 * (or the highest completed working set if this exercise has no prior history yet),
 * or null if no set qualifies.
 * Ranked by estimated 1RM, then weightKg, then set volume (weightKg * reps).
 */
export function findBestPRSetIndex(
  sets: WorkoutExerciseLog['sets'],
  historical: ExercisePRRecord | undefined
): number | null {
  let bestIdx: number | null = null;
  let best1RM = -1;
  let bestWeight = -1;
  let bestVolume = -1;

  for (let i = 0; i < sets.length; i++) {
    const s = sets[i];
    if (!s.completed) continue;
    const check = detectSetPR(s.weightKg, s.reps, s.isWarmup, historical);
    if (!check.isPR) continue;

    const vol = s.weightKg * s.reps;
    const isBetter =
      bestIdx === null ||
      check.estimated1RM > best1RM ||
      (check.estimated1RM === best1RM && s.weightKg > bestWeight) ||
      (check.estimated1RM === best1RM && s.weightKg === bestWeight && vol > bestVolume);

    if (isBetter) {
      bestIdx = i;
      best1RM = check.estimated1RM;
      bestWeight = s.weightKg;
      bestVolume = vol;
    }
  }

  return bestIdx;
}

/**
 * Summarizes the top new Personal Record per exercise achieved during the active workout.
 */
export function detectSessionPRs(
  exercises: WorkoutExerciseLog[],
  historicalPRs: Record<string, ExercisePRRecord>
): SessionExercisePR[] {
  const results: SessionExercisePR[] = [];

  for (const ex of exercises) {
    const baseline = lookupHistoricalPR(historicalPRs, ex.exerciseId, ex.exerciseName);
    const bestIdx = findBestPRSetIndex(ex.sets, baseline);
    if (bestIdx === null) continue;

    const bestSet = ex.sets[bestIdx];
    const check = detectSetPR(bestSet.weightKg, bestSet.reps, bestSet.isWarmup, baseline);
    results.push({
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      weightKg: bestSet.weightKg,
      reps: bestSet.reps,
      estimated1RM: check.estimated1RM,
      reasons: check.reasons,
    });
  }

  return results;
}
