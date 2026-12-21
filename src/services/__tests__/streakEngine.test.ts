import { describe, it, expect } from 'vitest';
import {
  applyWorkoutToStreak,
  computeStreakFromSessions,
  computeStreakStatus,
} from '../streakEngine';
import type { UserProfile, WorkoutSession } from '../../types';

const baseUser: UserProfile = {
  id: 'u1',
  email: 'u1@agon.app',
  name: 'Tester',
  currentStreakDays: 4,
  highestStreakDays: 4,
  missesThisWeek: 0,
  currentWeekNumber: 50,
  currentYear: 2026,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function makeSession(date: string): WorkoutSession {
  return {
    id: `s_${date}`,
    userId: 'u1',
    routineId: 'r1',
    routineDayId: 'd1',
    routineName: 'Push/Pull',
    dayName: 'Push',
    date,
    startTime: `${date}T10:00:00.000Z`,
    endTime: `${date}T11:00:00.000Z`,
    durationSeconds: 3600,
    exercises: [],
    cardios: [],
    totalVolumeKg: 1000,
  };
}

describe('streakEngine', () => {
  it('applies workout on new week and resets streak if previous misses exceeded 2', () => {
    const withMisses: UserProfile = { ...baseUser, missesThisWeek: 3, currentStreakDays: 6, highestStreakDays: 6 };
    const updated = applyWorkoutToStreak(withMisses, '2026-12-21');
    expect(updated.currentStreakDays).toBe(1);
    expect(updated.highestStreakDays).toBe(6);
    expect(updated.missesThisWeek).toBe(0);

    // Same-day workout is idempotent
    const sameDay = applyWorkoutToStreak(updated, '2026-12-21');
    expect(sameDay.currentStreakDays).toBe(1);
  });

  it('handles empty sessions and resets streak across weeks with too many misses or >10 day gap', () => {
    const empty = computeStreakFromSessions(baseUser, []);
    expect(empty.currentStreak).toBe(4);

    // Week with only 2 sessions (5 misses > 2) followed by next week resets streak
    const sessions = [
      makeSession('2026-11-02'),
      makeSession('2026-11-04'),
      makeSession('2026-11-10'),
    ];
    const res = computeStreakFromSessions({ ...baseUser, currentStreakDays: 0, highestStreakDays: 0 }, sessions);
    expect(res.currentStreak).toBe(1);
    expect(res.updatedUser.highestStreakDays).toBe(2);

    // Consecutive full 5-day week carries streak into the next week
    const fullWeek = [
      makeSession('2026-12-07'),
      makeSession('2026-12-08'),
      makeSession('2026-12-09'),
      makeSession('2026-12-10'),
      makeSession('2026-12-11'),
      makeSession('2026-12-14'),
    ];
    const carried = computeStreakFromSessions({ ...baseUser, currentStreakDays: 0, highestStreakDays: 0 }, fullWeek);
    expect(carried.currentStreak).toBe(6);
    expect(carried.updatedUser.highestStreakDays).toBe(6);
  });

  it('builds localized weekly streak status for pt-BR, en-US, and es-ES', () => {
    const wednesday = new Date('2026-12-16T12:00:00');
    const sessions = [makeSession('2026-12-14'), makeSession('2026-12-16')];

    const pt = computeStreakStatus(baseUser, sessions, 'pt-BR', wednesday);
    expect(pt.weekDaysStatus[0].dayName).toBe('Seg');
    expect(pt.daysTrainedThisWeek).toBe(2);
    expect(pt.missesThisWeek).toBe(1);
    expect(pt.shieldsRemaining).toBe(1);

    const en = computeStreakStatus(baseUser, sessions, 'en-US', wednesday);
    expect(en.weekDaysStatus[0].dayName).toBe('Mon');

    const es = computeStreakStatus(null, sessions, 'es-ES', wednesday);
    expect(es.weekDaysStatus[0].dayName).toBe('Lun');
    expect(es.currentStreakDays).toBe(0);
  });
});
