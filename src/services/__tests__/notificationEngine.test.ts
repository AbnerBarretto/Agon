import { describe, it, expect } from 'vitest';
import type { UserProfile, WorkoutSession } from '../../types';
import type { SupportedLanguage } from '../../i18n/types';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../../infra/preferencesRepo';
import {
  buildStreakReminderPlan,
  buildTestNotificationContent,
  computeInAppStreakAlert,
  getDaysSinceLastWorkout,
  isStreakActive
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
    expect(getDaysSinceLastWorkout(null, [], now)).toBeNull();
  });

  it('evaluates whether a streak is still active', () => {
    expect(isStreakActive({ currentStreakDays: 4, missesThisWeek: 1 }, 2)).toBe(true);
    expect(isStreakActive({ currentStreakDays: 4, missesThisWeek: 2 }, 5)).toBe(true);
    // Freshly trained today (daysSince === 0) keeps streak active even if earlier days in the week were missed
    expect(isStreakActive({ currentStreakDays: 1, missesThisWeek: 3 }, 0)).toBe(true);
    expect(isStreakActive({ currentStreakDays: 0, missesThisWeek: 0 }, 1)).toBe(false);
    expect(isStreakActive({ currentStreakDays: 4, missesThisWeek: 3 }, 3)).toBe(false);
    expect(isStreakActive({ currentStreakDays: 4, missesThisWeek: 0 }, 6)).toBe(false);
  });

  it('builds a 4-tier future reminder plan when streak is active and omits streak tiers when inactive', () => {
    const now = new Date('2026-12-21T10:00:00');
    const langs: SupportedLanguage[] = ['pt-BR', 'en-US', 'es-ES'];

    for (const lang of langs) {
      // With active streak & name (plural)
      const activePlan = buildStreakReminderPlan(
        makeUser({ lastWorkoutDate: '2026-12-21', currentStreakDays: 5 }),
        [makeSession('2026-12-21')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        lang,
        now
      );
      expect(activePlan).toHaveLength(4);
      expect(activePlan.map((p) => p.tier)).toEqual(['gentle', 'streak_risk', 'comeback', 'weekly']);
      expect(activePlan[0].title).toContain('Abner');
      expect(activePlan[0].scheduleAt.getHours()).toBe(18);

      // Active 1-day streak & no name, threshold = 1 day (covers singular/no-name branches)
      const singularActivePlan = buildStreakReminderPlan(
        makeUser({ name: '', lastWorkoutDate: '2026-12-21', currentStreakDays: 1 }),
        [makeSession('2026-12-21')],
        { ...DEFAULT_NOTIFICATION_PREFERENCES, inactivityDaysThreshold: 1 },
        lang,
        now
      );
      expect(singularActivePlan).toHaveLength(4);
      expect(singularActivePlan[0].body.length).toBeGreaterThan(10);
      expect(singularActivePlan[1].body.length).toBeGreaterThan(10);

      // Without active streak: skips gentle (2-day streak) and streak_risk tiers
      const noStreakPlan = buildStreakReminderPlan(
        makeUser({ name: '', lastWorkoutDate: undefined, currentStreakDays: 0 }),
        [],
        { ...DEFAULT_NOTIFICATION_PREFERENCES, inactivityDaysThreshold: 2 },
        lang,
        now
      );
      expect(noStreakPlan.map((p) => p.tier)).toEqual(['comeback', 'weekly']);
    }
  });

  it('returns empty plan when notifications are disabled or user is null, and skips streak_risk when turned off', () => {
    const now = new Date('2026-12-21T10:00:00');
    const user = makeUser({ lastWorkoutDate: '2026-12-21' });
    const sessions = [makeSession('2026-12-21')];

    expect(
      buildStreakReminderPlan(user, sessions, { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: false }, 'pt-BR', now)
    ).toEqual([]);
    expect(buildStreakReminderPlan(null, sessions, DEFAULT_NOTIFICATION_PREFERENCES, 'pt-BR', now)).toEqual([]);

    const withoutRisk = buildStreakReminderPlan(
      user,
      sessions,
      { ...DEFAULT_NOTIFICATION_PREFERENCES, streakRiskAlerts: false },
      'en-US',
      now
    );
    expect(withoutRisk.map((p) => p.tier)).toEqual(['gentle', 'comeback', 'weekly']);
  });

  it('schedules a fresh comeback reminder for today or tomorrow when user has been away 10+ days', () => {
    const user = makeUser({ lastWorkoutDate: '2026-12-01', currentStreakDays: 0 });
    const sessions = [makeSession('2026-12-01')];

    // Morning: schedules for today at 18:00
    const morning = new Date('2026-12-21T10:00:00');
    const morningPlan = buildStreakReminderPlan(user, sessions, DEFAULT_NOTIFICATION_PREFERENCES, 'es-ES', morning);
    expect(morningPlan).toHaveLength(1);
    expect(morningPlan[0].tier).toBe('comeback');
    expect(morningPlan[0].scheduleAt.getDate()).toBe(21);

    // Late night (after 18:00): rolls over to tomorrow at 18:00
    const lateNight = new Date('2026-12-21T22:00:00');
    const nextDayPlan = buildStreakReminderPlan(user, sessions, DEFAULT_NOTIFICATION_PREFERENCES, 'pt-BR', lateNight);
    expect(nextDayPlan).toHaveLength(1);
    expect(nextDayPlan[0].scheduleAt.getDate()).toBe(22);
  });

  it('computes urgent, gentle, and null in-app streak alerts only while streak is active', () => {
    const langs: SupportedLanguage[] = ['pt-BR', 'en-US', 'es-ES'];
    // Wednesday Dec 23, 2026 -> Mon(21) & Tue(22) missed = 2 misses -> 0 shields left (last chance today!)
    const wednesday = new Date('2026-12-23T12:00:00');
    // Thursday Dec 24, 2026 -> Mon(21), Tue(22), Wed(23) all missed = 3 misses -> streak already ended!
    const thursday = new Date('2026-12-24T12:00:00');

    for (const lang of langs) {
      // Urgent: active streak, 2 misses this week (0 shields left, still active today)
      const urgent = computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-20', currentStreakDays: 8 }),
        [makeSession('2026-12-20')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        lang,
        wednesday
      );
      expect(urgent?.severity).toBe('urgent');
      expect(urgent?.shieldsRemaining).toBe(0);

      // Gentle: active streak, trained Mon(21), missed Tue(22) = 1 shield left, 2 days since last workout
      const gentleWithStreak = computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-21', currentStreakDays: 4 }),
        [makeSession('2026-12-21')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        lang,
        wednesday
      );
      expect(gentleWithStreak?.severity).toBe('gentle');
      expect(gentleWithStreak?.shieldsRemaining).toBe(1);

      // Hidden when streak is 0 (inactive)
      const noStreak = computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-21', currentStreakDays: 0 }),
        [makeSession('2026-12-21')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        lang,
        wednesday
      );
      expect(noStreak).toBeNull();

      // Hidden when streak already ended (3 misses this week > MAX_WEEKLY_MISSES)
      const brokenStreak = computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-20', currentStreakDays: 8 }),
        [makeSession('2026-12-20')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        lang,
        thursday
      );
      expect(brokenStreak).toBeNull();
    }

    // Null cases: disabled, no user, trained today, no history, below threshold, gap > 10 days
    expect(
      computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-20' }),
        [],
        { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: false },
        'pt-BR',
        wednesday
      )
    ).toBeNull();
    expect(
      computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-23' }),
        [makeSession('2026-12-23')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        'pt-BR',
        wednesday
      )
    ).toBeNull();
    expect(
      computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: undefined }),
        [],
        DEFAULT_NOTIFICATION_PREFERENCES,
        'pt-BR',
        wednesday
      )
    ).toBeNull();
    expect(
      computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-22', currentStreakDays: 2 }),
        [makeSession('2026-12-22')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        'pt-BR',
        wednesday
      )
    ).toBeNull();
    expect(
      computeInAppStreakAlert(
        makeUser({ lastWorkoutDate: '2026-12-01', currentStreakDays: 5 }),
        [makeSession('2026-12-01')],
        DEFAULT_NOTIFICATION_PREFERENCES,
        'pt-BR',
        new Date('2026-12-21T12:00:00')
      )
    ).toBeNull();
  });

  it('builds localized test notification content with and without streak/name', () => {
    const langs: SupportedLanguage[] = ['pt-BR', 'en-US', 'es-ES'];
    for (const lang of langs) {
      const withStreak = buildTestNotificationContent(makeUser({ currentStreakDays: 5 }), lang);
      expect(withStreak.title.length).toBeGreaterThan(5);
      expect(withStreak.body).toContain('Abner');

      const withoutStreak = buildTestNotificationContent(makeUser({ name: '', currentStreakDays: 0 }), lang);
      expect(withoutStreak.body.length).toBeGreaterThan(10);
    }
  });
});
