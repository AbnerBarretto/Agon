import type { MuscleFatigueVolume, MuscleGroup, WorkoutSession } from '../types';
import { formatDateKey, getStartOfWeek } from './dateUtils';

export interface VolumeMetrics {
  dailyVolumeKg: number;
  weeklyVolumeKg: number;
  monthlyVolumeKg: number;
  totalAllTimeVolumeKg: number;
  recentDailyTrends: Array<{ date: string; label: string; volumeKg: number }>;
  recentWeeklyTrends: Array<{ weekLabel: string; volumeKg: number }>;
  recentMonthlyTrends: Array<{ monthLabel: string; volumeKg: number }>;
}

const ALL_MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'traps',
  'lats',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
  'calves'
];

const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/**
 * Computes daily, weekly, monthly, and all-time tonnage trends from workout sessions.
 * Complexity: O(n) time, O(1) extra buckets (7 days + 4 weeks + 4 months).
 */
export function computeVolumeMetrics(
  sessions: WorkoutSession[],
  now: Date = new Date()
): VolumeMetrics {
  const todayKey = formatDateKey(now);
  const startOfCurrentWeek = getStartOfWeek(now);
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let dailyVolumeKg = 0;
  let weeklyVolumeKg = 0;
  let monthlyVolumeKg = 0;
  let totalAllTimeVolumeKg = 0;

  const dailyMap = new Map<string, number>();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    dailyMap.set(formatDateKey(d), 0);
  }

  const weekRanges: Array<{ label: string; start: Date; end: Date; volumeKg: number }> = [];
  for (let w = 3; w >= 0; w -= 1) {
    const start = new Date(startOfCurrentWeek);
    start.setDate(start.getDate() - w * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const label = w === 0 ? 'Atual' : w === 1 ? 'Passada' : `-${w} sem`;
    weekRanges.push({ label, start, end, volumeKg: 0 });
  }

  const monthBuckets: Array<{ key: string; monthLabel: string; volumeKg: number }> = [];
  for (let m = 3; m >= 0; m -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthBuckets.push({
      key,
      monthLabel: MONTH_LABELS[d.getMonth()],
      volumeKg: 0
    });
  }

  for (const session of sessions) {
    const vol = session.totalVolumeKg || 0;
    totalAllTimeVolumeKg += vol;

    const sDate = new Date(`${session.date}T12:00:00`);
    if (session.date === todayKey) dailyVolumeKg += vol;
    if (sDate >= startOfCurrentWeek) weeklyVolumeKg += vol;
    if (sDate >= startOfCurrentMonth) monthlyVolumeKg += vol;

    if (dailyMap.has(session.date)) {
      dailyMap.set(session.date, (dailyMap.get(session.date) || 0) + vol);
    }

    for (const wr of weekRanges) {
      if (sDate >= wr.start && sDate < wr.end) {
        wr.volumeKg += vol;
      }
    }

    const monthKey = session.date.slice(0, 7);
    const mb = monthBuckets.find((b) => b.key === monthKey);
    if (mb) mb.volumeKg += vol;
  }

  return {
    dailyVolumeKg,
    weeklyVolumeKg,
    monthlyVolumeKg,
    totalAllTimeVolumeKg,
    recentDailyTrends: Array.from(dailyMap.entries()).map(([date, volumeKg]) => {
      const parts = date.split('-');
      return { date, label: `${parts[2]}/${parts[1]}`, volumeKg };
    }),
    recentWeeklyTrends: weekRanges.map((w) => ({ weekLabel: w.label, volumeKg: w.volumeKg })),
    recentMonthlyTrends: monthBuckets.map((m) => ({ monthLabel: m.monthLabel, volumeKg: m.volumeKg }))
  };
}

/**
 * Computes normalized activation scores (0..1) per muscle group for the 2D anatomical heatmap.
 * Complexity: O(s * e * t) where s=sessions, e=exercises, t=sets in the filtered period.
 */
export function computeMuscleFatigueMap(
  sessions: WorkoutSession[],
  period: 'today' | 'week' | 'month' = 'week',
  now: Date = new Date()
): Record<MuscleGroup, MuscleFatigueVolume> {
  const todayKey = formatDateKey(now);
  const startOfWeek = getStartOfWeek(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const result = {} as Record<MuscleGroup, MuscleFatigueVolume>;
  for (const muscle of ALL_MUSCLE_GROUPS) {
    result[muscle] = { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 };
  }

  const filteredSessions = sessions.filter((s) => {
    const sDate = new Date(`${s.date}T12:00:00`);
    if (period === 'today') return s.date === todayKey;
    if (period === 'week') return sDate >= startOfWeek;
    if (period === 'month') return sDate >= startOfMonth;
    return true;
  });

  for (const session of filteredSessions) {
    for (const ex of session.exercises) {
      const completedSets = ex.sets.filter((s) => s.completed);
      const setCount = completedSets.length;
      const exVolume = completedSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);

      for (const muscle of ex.primaryMuscles) {
        if (result[muscle]) {
          result[muscle].totalSets += setCount;
          result[muscle].totalVolumeKg += exVolume;
          if (!result[muscle].lastTrainedDate || session.date > result[muscle].lastTrainedDate) {
            result[muscle].lastTrainedDate = session.date;
          }
        }
      }
    }
  }

  let maxSets = 1;
  for (const muscle of ALL_MUSCLE_GROUPS) {
    if (result[muscle].totalSets > maxSets) {
      maxSets = result[muscle].totalSets;
    }
  }

  for (const muscle of ALL_MUSCLE_GROUPS) {
    const m = result[muscle];
    m.intensityScore = m.totalSets === 0 ? 0 : Math.min(1, Math.max(0.15, m.totalSets / maxSets));
  }

  return result;
}
