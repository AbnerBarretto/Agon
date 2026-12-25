import { describe, it, expect } from 'vitest';
import {
  formatWorkoutTimer,
  renumberSets,
  calculateWarmupWeight,
  calculateWorkoutVolume,
  cleanRoutineDayTitle,
  buildInitialExerciseLogs,
  buildInitialCardioLogs,
  buildExerciseLogFromDefinition,
  calculateBarbellPlates,
  calculateExerciseVolume,
  computeProgressiveOverloadHint,
  formatRestPillLabel,
  hasRoutineExercisesChanged,
  applySessionExercisesToRoutineDay,
} from '../workoutEngine';
import type { ExerciseDefinition, RoutineDay, WorkoutExerciseLog } from '../../types';

describe('workoutEngine', () => {
  it('formats timers as MM:SS under 1 hour and HH:MM:SS at or above 1 hour', () => {
    expect(formatWorkoutTimer(0)).toBe('00:00');
    expect(formatWorkoutTimer(65)).toBe('01:05');
    expect(formatWorkoutTimer(3661)).toBe('01:01:01');
    expect(formatWorkoutTimer(-10)).toBe('00:00');
  });

  it('renumbers working sets sequentially while keeping warmup sets at 0', () => {
    const sets: WorkoutExerciseLog['sets'] = [
      { setNumber: 1, reps: 12, weightKg: 20, completed: false, isWarmup: true },
      { setNumber: 9, reps: 10, weightKg: 60, completed: false, isWarmup: false },
      { setNumber: 5, reps: 8, weightKg: 60, completed: false, isWarmup: true },
      { setNumber: 3, reps: 8, weightKg: 65, completed: true, isWarmup: false },
    ];
    const result = renumberSets(sets);
    expect(result.map((s) => s.setNumber)).toEqual([0, 1, 0, 2]);
  });

  it('calculates warmup weight as ~50% rounded to nearest 2 kg with fallback', () => {
    expect(calculateWarmupWeight(undefined)).toBe(10);
    expect(calculateWarmupWeight(0)).toBe(10);
    expect(calculateWarmupWeight(2)).toBe(2);
    expect(calculateWarmupWeight(60)).toBe(30);
    expect(calculateWarmupWeight(55)).toBe(28);
  });

  it('calculates total volume only from completed sets', () => {
    const exercises: WorkoutExerciseLog[] = [
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        primaryMuscles: ['chest'],
        sets: [
          { setNumber: 1, reps: 10, weightKg: 80, completed: true },
          { setNumber: 2, reps: 8, weightKg: 80, completed: false },
        ],
      },
      {
        exerciseId: 'row',
        exerciseName: 'Row',
        primaryMuscles: ['lats'],
        sets: [{ setNumber: 1, reps: 12, weightKg: 50, completed: true }],
      },
    ];
    expect(calculateWorkoutVolume(exercises)).toBe(1400);
  });

  it('cleans legacy Portuguese Treino prefixes from day titles', () => {
    expect(cleanRoutineDayTitle('Treino A - Push')).toBe('Push');
    expect(cleanRoutineDayTitle('Treino B2: Pull')).toBe('Pull');
    expect(cleanRoutineDayTitle('Legs')).toBe('Legs');
  });

  it('hydrates initial exercise and cardio logs using last performance when available', () => {
    const routineDay: RoutineDay = {
      id: 'day-1',
      name: 'Treino A - Push',
      exercises: [
        { exerciseId: 'bench', targetSets: 2, targetReps: 10, targetWeightKg: 40, restSeconds: 90 },
      ],
      cardios: [{ cardioId: 'run', name: 'Treadmill', durationMinutes: 20, intensity: 'moderado' }],
    };
    const catalog: ExerciseDefinition[] = [
      {
        id: 'bench',
        name: 'Bench Press',
        primaryMuscles: ['chest'],
        category: 'peito',
        defaultSets: 3,
        defaultReps: 10,
      },
    ];

    const logs = buildInitialExerciseLogs(routineDay, catalog, () => ({
      date: '2026-12-19',
      bestWeightKg: 80,
      bestReps: 8,
      sets: [{ reps: 8, weightKg: 80 }],
    }));

    expect(logs).toHaveLength(1);
    expect(logs[0].exerciseName).toBe('Bench Press');
    expect(logs[0].sets).toHaveLength(2);
    expect(logs[0].sets[0]).toMatchObject({ setNumber: 1, reps: 8, weightKg: 80, completed: false });
    expect(logs[0].sets[1]).toMatchObject({ setNumber: 2, reps: 8, weightKg: 80, completed: false });

    const cardios = buildInitialCardioLogs(routineDay);
    expect(cardios).toEqual([
      { cardioId: 'run', name: 'Treadmill', durationMinutes: 20, intensity: 'moderado', completed: false },
    ]);
  });

  it('builds exercise logs from definitions, detects routine changes, and applies them back to RoutineDay', () => {
    const def: ExerciseDefinition = {
      id: 'pullup',
      name: 'Barra Fixa',
      primaryMuscles: ['lats'],
      category: 'costas',
      defaultSets: 3,
      defaultReps: 8,
    };

    const freshLog = buildExerciseLogFromDefinition(def, null);
    expect(freshLog.exerciseId).toBe('pullup');
    expect(freshLog.sets).toHaveLength(3);
    expect(freshLog.sets[0]).toMatchObject({ setNumber: 1, reps: 8, weightKg: 20, completed: false });

    const withHistoryLog = buildExerciseLogFromDefinition(def, {
      date: '2026-12-20',
      bestWeightKg: 15,
      bestReps: 10,
      sets: [{ reps: 10, weightKg: 15 }],
    });
    expect(withHistoryLog.sets[0]).toMatchObject({ reps: 10, weightKg: 15 });

    const originalDay: RoutineDay = {
      id: 'day-1',
      name: 'Pull',
      exercises: [{ exerciseId: 'row', targetSets: 3, targetReps: 10, restSeconds: 90 }],
      cardios: [],
    };
    const sameExercises: WorkoutExerciseLog[] = [
      {
        exerciseId: 'row',
        exerciseName: 'Remada',
        primaryMuscles: ['lats'],
        sets: [
          { setNumber: 0, reps: 12, weightKg: 20, completed: true, isWarmup: true },
          { setNumber: 1, reps: 10, weightKg: 60, completed: true },
        ],
      },
    ];
    expect(hasRoutineExercisesChanged(originalDay, sameExercises)).toBe(false);
    expect(hasRoutineExercisesChanged(originalDay, [...sameExercises, freshLog])).toBe(true);
    expect(hasRoutineExercisesChanged(originalDay, [freshLog])).toBe(true);

    expect(formatRestPillLabel(0, 'Desligado')).toBe('Desligado');
    expect(formatRestPillLabel(45, 'Desligado')).toBe('45s');
    expect(formatRestPillLabel(90, 'Desligado')).toBe('1min 30s');
    expect(formatRestPillLabel(120, 'Desligado')).toBe('2min');

    const updatedDay = applySessionExercisesToRoutineDay(
      originalDay,
      [...sameExercises, freshLog],
      { pullup: 120 }
    );
    expect(updatedDay.exercises).toHaveLength(2);
    expect(updatedDay.exercises[0]).toMatchObject({
      exerciseId: 'row',
      restSeconds: 90,
      targetSets: 1,
      targetReps: 10,
      targetWeightKg: 60,
    });
    expect(updatedDay.exercises[1]).toMatchObject({
      exerciseId: 'pullup',
      restSeconds: 120,
      targetSets: 3,
      targetReps: 8,
    });
  });

  it('computes exercise volume, progressive overload hints, and barbell plate breakdowns', () => {
    const ex: WorkoutExerciseLog = {
      exerciseId: 'bench',
      exerciseName: 'Supino',
      primaryMuscles: ['chest'],
      sets: [
        { setNumber: 1, reps: 10, weightKg: 80, completed: true },
        { setNumber: 2, reps: 8, weightKg: 80, completed: false },
      ],
    };
    expect(calculateExerciseVolume(ex)).toBe(800);

    expect(computeProgressiveOverloadHint(null)).toBeNull();
    expect(computeProgressiveOverloadHint({ date: '2026-12-20', bestWeightKg: 60, bestReps: 10 })).toEqual({
      weightKg: 62.5,
      reps: 10,
      deltaLabel: '+2.5 kg',
    });
    expect(computeProgressiveOverloadHint({ date: '2026-12-20', bestWeightKg: 60, bestReps: 8 })).toEqual({
      weightKg: 60,
      reps: 9,
      deltaLabel: '+1 rep',
    });

    expect(calculateBarbellPlates(20, 20)).toEqual({
      barWeightKg: 20,
      perSide: [],
      exactTotalKg: 20,
      remainderKg: 0,
    });
    expect(calculateBarbellPlates(80, 20)).toEqual({
      barWeightKg: 20,
      perSide: [25, 5],
      exactTotalKg: 80,
      remainderKg: 0,
    });
    expect(calculateBarbellPlates(67.5, 20)).toEqual({
      barWeightKg: 20,
      perSide: [20, 2.5, 1.25],
      exactTotalKg: 67.5,
      remainderKg: 0,
    });
  });
});
