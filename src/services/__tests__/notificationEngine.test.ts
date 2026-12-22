import { describe, it, expect } from 'vitest';
import type { UserProfile, WorkoutSession } from '../../types';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../../infra/preferencesRepo';
import {
  buildStreakReminderPlan,
  buildTestNotificationContent,
  computeInAppStreakAlert,
  getDaysSinceLastWorkout
} from '../notificationEngine';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u1',
    name: 'Abner Silva',
    email: 'abner@agon.app',
    currentStreakDays: 6,
    highestStreakDays: 12,
    missesThisWeek: 0,
    currentWeekNumber: 51,
    currentYear: 2026,
    createdAt: '2026-01-01T00:00:00Z',
    lastWorkoutDate: '2026-12-18',
    ...overrides
  };
}

function makeSession(date: string): WorkoutSession {
  return {
    id: `s-${date}`,
    userId: 'u1',
    dayName: 'Treino A',
    date,
    startTime: `${date}T10:00:00Z`,
    endTime: `${date}T11:00:00Z`,
    durationSeconds: 3600,
    exercises: [],
    cardios: [],
    totalVolumeKg: 5000
  };
}

describe('notificationEngine', () => {
  it('computes calendar days since last workout', () => {
    const now = new Date('2026-12-21T10:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-18' });
    expect(getDaysSinceLastWorkout(user, [makeSession('2026-12-18')], now)).toBe(3);
    expect(getDaysSinceLastWorkout(makeUser({ lastWorkoutDate: undefined }), [], now)).toBeNull();
  });

  it('builds a 4-tier future reminder plan after a workout', () => {
    const now = new Date('2026-12-21T10:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-21', currentStreakDays: 5 });
    const sessions = [makeSession('2026-12-21')];

    const plan = buildStreakReminderPlan(user, sessions, DEFAULT_NOTIFICATION_PREFERENCES, 'pt-BR', now);
    expect(plan).toHaveLength(4);
    expect(plan.map((p) => p.tier)).toEqual(['gentle', 'streak_risk', 'comeback', 'weekly']);
    expect(plan[0].title).toContain('Abner');
    expect(plan[1].title).toContain('5 dias');
    expect(plan[0].scheduleAt.getHours()).toBe(18);
    expect(plan[0].scheduleAt.getDate()).toBe(23); // 2 days after Dec 21
    expect(plan[1].scheduleAt.getDate()).toBe(24); // 3 days after Dec 21
  });

  it('returns empty plan when notifications are disabled and skips streak_risk when turned off', () => {
    const now = new Date('2026-12-21T10:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-21' });
    const sessions = [makeSession('2026-12-21')];

    expect(
      buildStreakReminderPlan(user, sessions, { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: false }, 'pt-BR', now)
    ).toEqual([]);

    const withoutRisk = buildStreakReminderPlan(
      user,
      sessions,
      { ...DEFAULT_NOTIFICATION_PREFERENCES, streakRiskAlerts: false },
      'en-US',
      now
    );
    expect(withoutRisk.map((p) => p.tier)).toEqual(['gentle', 'comeback', 'weekly']);
  });

  it('schedules a fresh comeback reminder when the user has been away for 10+ days', () => {
    const now = new Date('2026-12-21T10:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-01', currentStreakDays: 0 });
    const plan = buildStreakReminderPlan(
      user,
      [makeSession('2026-12-01')],
      DEFAULT_NOTIFICATION_PREFERENCES,
      'es-ES',
      now
    );
    expect(plan).toHaveLength(1);
    expect(plan[0].tier).toBe('comeback');
    expect(plan[0].scheduleAt.getTime()).toBeGreaterThan(now.getTime());
  });

  it('computes urgent and gentle in-app streak alerts accurately', () => {
    // Thursday Dec 24, 2026 -> Mon(21), Tue(22), Wed(23) all missed = 3 misses -> 0 shields remaining
    const thursday = new Date('2026-12-24T12:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-20', currentStreakDays: 8 });
    const urgent = computeInAppStreakAlert(
      user,
      [makeSession('2026-12-20')],
      DEFAULT_NOTIFICATION_PREFERENCES,
      'pt-BR',
      thursday
    );
    expect(urgent).not.toBeNull();
    expect(urgent?.severity).toBe('urgent');
    expect(urgent?.title).toContain('8 dias');

    // Trained today -> no alert
    const trainedToday = computeInAppStreakAlert(
      makeUser({ lastWorkoutDate: '2026-12-24' }),
      [makeSession('2026-12-24')],
      DEFAULT_NOTIFICATION_PREFERENCES,
      'pt-BR',
      thursday
    );
    expect(trainedToday).toBeNull();

    // Gentle alert: trained Monday (21), now Wednesday (23) -> 2 days since, 1 miss (Tue), 1 shield left
    const wednesday = new Date('2026-12-23T12:00:00');
    const gentle = computeInAppStreakAlert(
      makeUser({ lastWorkoutDate: '2026-12-21', currentStreakDays: 4 }),
      [makeSession('2026-12-21')],
      DEFAULT_NOTIFICATION_PREFERENCES,
      'pt-BR',
      wednesday
    );
    expect(gentle).not.toBeNull();
    expect(gentle?.severity).toBe('gentle');
    expect(gentle?.shieldsRemaining).toBe(1);
  });

  it('builds localized test notification content', () => {
    const content = buildTestNotificationContent(makeUser({ currentStreakDays: 5 }), 'pt-BR');
    expect(content.title).toContain('Agon');
    expect(content.body).toContain('Abner');
    expect(content.body).toContain('5 dias');
  });
});
