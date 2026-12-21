import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgonCloudSync } from '../services/supabaseClient';
import { SessionsRepo } from './sessionsRepo';

describe('SessionsRepo (infra)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
  });

  it('prepends sessions and computes last exercise performance and last day session', () => {
    SessionsRepo.prependSession({
      id: 's1',
      userId: 'u1',
      routineDayId: 'day_push',
      dayName: 'Push',
      date: '2026-12-19',
      startTime: '2026-12-19T10:00:00.000Z',
      endTime: '2026-12-19T10:45:00.000Z',
      durationSeconds: 2700,
      totalVolumeKg: 1400,
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          exerciseName: 'Supino Reto com Barra',
          primaryMuscles: ['chest'],
          sets: [
            { setNumber: 1, reps: 10, weightKg: 60, completed: true },
            { setNumber: 2, reps: 8, weightKg: 75, completed: true }
          ]
        }
      ],
      cardios: []
    });

    const perf = SessionsRepo.getLastExercisePerformance('supino-reto-barra');
    expect(perf?.bestWeightKg).toBe(75);
    expect(perf?.bestReps).toBe(8);
    expect(SessionsRepo.getLastDaySession('other_id', 'push')?.id).toBe('s1');
  });

  it('upserts and sorts bodyweight logs chronologically', () => {
    SessionsRepo.logBodyweight(80.5, '2026-12-20');
    SessionsRepo.logBodyweight(79.8, '2026-12-18');
    SessionsRepo.logBodyweight(80.1, '2026-12-20');

    expect(SessionsRepo.getBodyweightLogs()).toEqual([
      { date: '2026-12-18', weightKg: 79.8 },
      { date: '2026-12-20', weightKg: 80.1 }
    ]);
  });
});
