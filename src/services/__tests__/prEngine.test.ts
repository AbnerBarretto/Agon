import { describe, it, expect } from 'vitest';
import {
  estimateOneRepMax,
  computeHistoricalPRs,
  detectSetPR,
  detectSessionPRs,
  findBestPRSetIndex,
  lookupHistoricalPR,
} from '../prEngine';
import type { WorkoutExerciseLog, WorkoutSession } from '../../types';

function makeSession(id: string, exercises: WorkoutExerciseLog[]): WorkoutSession {
  return {
    id,
    userId: 'u1',
    routineId: 'r1',
    routineDayId: 'd1',
    dayName: 'Push',
    date: '2026-12-19',
    startTime: '2026-12-19T10:00:00.000Z',
    endTime: '2026-12-19T11:00:00.000Z',
    durationSeconds: 3600,
    totalVolumeKg: 1000,
    exercises,
    cardios: [],
  };
}

describe('prEngine', () => {
  it('estimates 1RM using Epley formula and guards invalid/single-rep inputs', () => {
    expect(estimateOneRepMax(0, 10)).toBe(0);
    expect(estimateOneRepMax(100, 0)).toBe(0);
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(90, 10)).toBe(120);
  });

  it('computes historical PR baselines ignoring warmup and incomplete sets', () => {
    const sessions = [
      makeSession('s1', [
        {
          exerciseId: 'bench',
          exerciseName: 'Bench Press',
          primaryMuscles: ['chest'],
          sets: [
            { setNumber: 0, weightKg: 150, reps: 5, completed: true, isWarmup: true },
            { setNumber: 1, weightKg: 120, reps: 10, completed: false },
            { setNumber: 2, weightKg: 80, reps: 10, completed: true },
          ],
        },
      ]),
      makeSession('s2', [
        {
          exerciseId: 'bench',
          exerciseName: 'Bench Press',
          primaryMuscles: ['chest'],
          sets: [{ setNumber: 1, weightKg: 90, reps: 8, completed: true }],
        },
      ]),
    ];

    const prs = computeHistoricalPRs(sessions);
    expect(prs.bench.bestWeightKg).toBe(90);
    expect(prs.bench.bestEstimated1RM).toBe(estimateOneRepMax(90, 8));
    expect(prs.bench.bestSetVolumeKg).toBe(800);
  });

  it('detects weight, 1RM, volume PRs, first-ever PRs, and matches across routines by normalized name', () => {
    const baseline = { bestWeightKg: 80, bestEstimated1RM: 106.7, bestSetVolumeKg: 800 };

    // First-ever exercise establishes initial PR on valid working set, never on warmup
    expect(detectSetPR(50, 10, false, undefined).isPR).toBe(true);
    expect(detectSetPR(100, 10, true, undefined).isPR).toBe(false);
    expect(detectSetPR(100, 10, true, baseline).isPR).toBe(false);
    expect(detectSetPR(80, 8, false, baseline).isPR).toBe(false);

    const weightAnd1rm = detectSetPR(85, 10, false, baseline);
    expect(weightAnd1rm.isPR).toBe(true);
    expect(weightAnd1rm.reasons).toEqual(['weight', '1rm', 'volume']);

    // Cross-routine lookup by normalized exercise name
    const historical = computeHistoricalPRs([
      makeSession('s_cross', [
        {
          exerciseId: 'import_supino',
          exerciseName: 'Supino Reto com Barra',
          primaryMuscles: ['chest'],
          sets: [{ setNumber: 1, weightKg: 80, reps: 10, completed: true }],
        },
      ]),
    ]);
    expect(lookupHistoricalPR(historical, 'different-id', 'supino reto com barra')?.bestWeightKg).toBe(80);
  });

  it('summarizes the single highest PR per exercise across all exercises in the session', () => {
    const historical = {
      bench: { bestWeightKg: 80, bestEstimated1RM: 106.7, bestSetVolumeKg: 800 },
    };

    const activeExercises: WorkoutExerciseLog[] = [
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        primaryMuscles: ['chest'],
        sets: [
          { setNumber: 1, weightKg: 82.5, reps: 10, completed: true },
          { setNumber: 2, weightKg: 90, reps: 8, completed: true },
          { setNumber: 3, weightKg: 100, reps: 10, completed: false },
        ],
      },
      {
        exerciseId: 'new-ex',
        exerciseName: 'New Exercise',
        primaryMuscles: ['biceps'],
        sets: [
          { setNumber: 1, weightKg: 15, reps: 12, completed: true },
          { setNumber: 2, weightKg: 20, reps: 12, completed: true },
        ],
      },
    ];

    const sessionPRs = detectSessionPRs(activeExercises, historical);
    expect(sessionPRs).toHaveLength(2);
    expect(sessionPRs[0]).toMatchObject({ exerciseId: 'bench', weightKg: 90, reps: 8 });
    expect(sessionPRs[1]).toMatchObject({ exerciseId: 'new-ex', weightKg: 20, reps: 12 });

    // Only the single highest completed PR set index is returned for each exercise
    expect(findBestPRSetIndex(activeExercises[0].sets, historical.bench)).toBe(1);
    expect(findBestPRSetIndex(activeExercises[1].sets, undefined)).toBe(1);
  });
});
