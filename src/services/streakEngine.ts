import type { UserProfile, WorkoutSession } from '../types';
import type { SupportedLanguage } from '../i18n/types';
import { formatDateKey, getISOWeekNumber, getStartOfWeek } from './dateUtils';

const MAX_WEEKLY_MISSES = 2;
const MAX_STREAK_GAP_DAYS = 5;

export interface StreakStatus {
  currentStreakDays: number;
  highestStreakDays: number;
  shieldsRemaining: number;
  missesThisWeek: number;
  daysTrainedThisWeek: number;
  weekDaysStatus: Array<{
    dayName: string;
    dateKey: string;
    trained: boolean;
    isToday: boolean;
    isPast: boolean;
  }>;
}

/** Pure update of a user's streak counters after logging a single workout date. */
export function applyWorkoutToStreak(user: UserProfile, workoutDateKey: string): UserProfile {
  const next: UserProfile = { ...user };
  const workoutDate = new Date(`${workoutDateKey}T12:00:00`);
  const { week: workoutWeek, year: workoutYear } = getISOWeekNumber(workoutDate);

  if (next.currentWeekNumber !== workoutWeek || next.currentYear !== workoutYear) {
    if (next.missesThisWeek > MAX_WEEKLY_MISSES) {
      next.currentStreakDays = 0;
    }
    next.missesThisWeek = 0;
    next.currentWeekNumber = workoutWeek;
    next.currentYear = workoutYear;
  }

  if (next.lastWorkoutDate !== workoutDateKey) {
    next.currentStreakDays += 1;
    if (next.currentStreakDays > next.highestStreakDays) {
      next.highestStreakDays = next.currentStreakDays;
    }
    next.lastWorkoutDate = workoutDateKey;
  }

  return next;
}

/**
 * Pure chronological streak calculation across all workout sessions
 * using Agon's ISO-week tolerance rule (up to 2 missed days per week).
 *
 * Complexity: O(n log n) time for sorting unique dates, O(n) space.
 */
export function computeStreakFromSessions(
  user: UserProfile,
  sessions: WorkoutSession[]
): { updatedUser: UserProfile; currentStreak: number } {
  const uniqueDates = Array.from(
    new Set(sessions.map((s) => s.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  ).sort();

  if (uniqueDates.length === 0) {
    return { updatedUser: user, currentStreak: user.currentStreakDays || 0 };
  }

  const weekCounts = new Map<string, { year: number; week: number; count: number }>();
  for (const dateKey of uniqueDates) {
    const dt = new Date(`${dateKey}T12:00:00`);
    const { week, year } = getISOWeekNumber(dt);
    const key = `${year}-W${String(week).padStart(2, '0')}`;
    const existing = weekCounts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      weekCounts.set(key, { year, week, count: 1 });
    }
  }

  let currentStreak = 0;
  let highestStreak = user.highestStreakDays || 0;
  let prevWeekKey: string | null = null;
  let prevDateMs: number | null = null;

  for (const dateKey of uniqueDates) {
    const dt = new Date(`${dateKey}T12:00:00`);
    const { week, year } = getISOWeekNumber(dt);
    const weekKey = `${year}-W${String(week).padStart(2, '0')}`;

    if (prevDateMs !== null && prevWeekKey !== null && weekKey !== prevWeekKey) {
      const diffDays = Math.round((dt.getTime() - prevDateMs) / 86400000);
      const prevEntry = weekCounts.get(prevWeekKey);
      const prevMisses = prevEntry ? Math.max(0, 7 - prevEntry.count) : 7;
      if (prevMisses > MAX_WEEKLY_MISSES || diffDays > MAX_STREAK_GAP_DAYS) {
        currentStreak = 0;
      }
    }

    currentStreak += 1;
    if (currentStreak > highestStreak) {
      highestStreak = currentStreak;
    }
    prevWeekKey = weekKey;
    prevDateMs = dt.getTime();
  }

  const lastDateKey = uniqueDates[uniqueDates.length - 1];
  const lastDt = new Date(`${lastDateKey}T12:00:00`);
  const { week: lastWeek, year: lastYear } = getISOWeekNumber(lastDt);
  const lastWeekEntry = weekCounts.get(`${lastYear}-W${String(lastWeek).padStart(2, '0')}`);

  const updatedUser: UserProfile = {
    ...user,
    currentStreakDays: currentStreak,
    highestStreakDays: highestStreak,
    lastWorkoutDate: lastDateKey,
    currentWeekNumber: lastWeek,
    currentYear: lastYear,
    missesThisWeek: lastWeekEntry ? Math.max(0, 7 - lastWeekEntry.count) : 0
  };

  return { updatedUser, currentStreak };
}

/** Pure builder for the weekly streak status widget shown on Today & Progress screens. */
export function computeStreakStatus(
  user: UserProfile | null,
  sessions: WorkoutSession[],
  lang: SupportedLanguage = 'pt-BR',
  now: Date = new Date()
): StreakStatus {
  const streak = user?.currentStreakDays || 0;
  const highest = user?.highestStreakDays || 0;
  const startOfWeek = getStartOfWeek(now);

  const dayNames =
    lang === 'en-US'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : lang === 'es-ES'
        ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
        : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  const trainedDates = new Set(sessions.map((s) => s.date));
  const todayKey = formatDateKey(now);
  const todayStartMs = new Date(now).setHours(0, 0, 0, 0);

  let daysTrainedCount = 0;
  const weekDaysStatus = dayNames.map((dayName, i) => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    const dateKey = formatDateKey(d);
    const trained = trainedDates.has(dateKey);
    if (trained) daysTrainedCount += 1;

    return {
      dayName,
      dateKey,
      trained,
      isToday: dateKey === todayKey,
      isPast: d.getTime() < todayStartMs
    };
  });

  const pastDaysWithoutWorkout = weekDaysStatus.filter((d) => d.isPast && !d.trained).length;
  const misses = Math.min(pastDaysWithoutWorkout, 7);
  const shieldsRemaining = Math.max(0, MAX_WEEKLY_MISSES - misses);

  return {
    currentStreakDays: streak,
    highestStreakDays: highest,
    shieldsRemaining,
    missesThisWeek: misses,
    daysTrainedThisWeek: daysTrainedCount,
    weekDaysStatus
  };
}
