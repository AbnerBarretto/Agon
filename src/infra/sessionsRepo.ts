import type { WorkoutSession, WorkoutSetRecord } from '../types';
import { AgonIndexedDB } from '../services/indexedDb';
import { AgonCloudSync } from '../services/supabaseClient';
import { formatDateKey } from '../services/dateUtils';
import { SyncQueueRepo } from './syncQueueRepo';

export const WORKOUT_SESSIONS_STORAGE_KEY = 'agon_workout_sessions';
export const BODYWEIGHT_LOGS_STORAGE_KEY = 'agon_bodyweight_logs';

export interface ExercisePerformanceSummary {
  date: string;
  sets: WorkoutSetRecord[];
  bestWeightKg: number;
  bestReps: number;
}

export interface BodyweightLog {
  date: string;
  weightKg: number;
}

/**
 * Infrastructure repository for workout session history, automatic load memory,
 * and bodyweight tracking logs.
 */
export const SessionsRepo = {
  getSessions(): WorkoutSession[] {
    const raw = localStorage.getItem(WORKOUT_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveAllSessions(sessions: WorkoutSession[]): void {
    localStorage.setItem(WORKOUT_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    void AgonIndexedDB.putAll('sessions', sessions);
  },

  prependSession(session: WorkoutSession): WorkoutSession {
    const sessions = this.getSessions();
    sessions.unshift(session);
    localStorage.setItem(WORKOUT_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    void AgonIndexedDB.put('sessions', session);
    SyncQueueRepo.dispatchOrQueue(
      { key: `session:${session.id}`, kind: 'session', session },
      () => AgonCloudSync.pushWorkoutSession(session)
    );
    return session;
  },

  getLastExercisePerformance(exerciseId: string): ExercisePerformanceSummary | null {
    const sessions = this.getSessions();
    for (const session of sessions) {
      const foundEx = session.exercises.find((e) => e.exerciseId === exerciseId);
      if (foundEx && foundEx.sets.length > 0) {
        const completedSets = foundEx.sets.filter((s) => s.completed);
        const setsToUse = completedSets.length > 0 ? completedSets : foundEx.sets;
        let bestWeightKg = 0;
        let bestReps = 0;
        for (const s of setsToUse) {
          if (s.weightKg > bestWeightKg || (s.weightKg === bestWeightKg && s.reps > bestReps)) {
            bestWeightKg = s.weightKg;
            bestReps = s.reps;
          }
        }
        return {
          date: session.date,
          sets: setsToUse,
          bestWeightKg,
          bestReps
        };
      }
    }
    return null;
  },

  getLastDaySession(routineDayId: string, dayName?: string): WorkoutSession | null {
    const sessions = this.getSessions();
    return (
      sessions.find(
        (s) =>
          s.routineDayId === routineDayId ||
          (dayName && s.dayName.toLowerCase() === dayName.toLowerCase())
      ) || null
    );
  },

  getBodyweightLogs(): BodyweightLog[] {
    const raw = localStorage.getItem(BODYWEIGHT_LOGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  saveAllBodyweightLogs(logs: BodyweightLog[]): void {
    localStorage.setItem(BODYWEIGHT_LOGS_STORAGE_KEY, JSON.stringify(logs));
    void AgonIndexedDB.putAll('bodyweight', logs);
  },

  logBodyweight(weightKg: number, dateKey: string = formatDateKey(), userId?: string): void {
    const logs = this.getBodyweightLogs();
    const existingIdx = logs.findIndex((l) => l.date === dateKey);
    if (existingIdx >= 0) {
      logs[existingIdx].weightKg = weightKg;
    } else {
      logs.push({ date: dateKey, weightKg });
    }
    logs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    localStorage.setItem(BODYWEIGHT_LOGS_STORAGE_KEY, JSON.stringify(logs));
    void AgonIndexedDB.put('bodyweight', { date: dateKey, weightKg });

    if (userId) {
      SyncQueueRepo.dispatchOrQueue(
        { key: `bodyweight:${userId}:${dateKey}`, kind: 'bodyweight', userId, date: dateKey, weightKg },
        () => AgonCloudSync.pushBodyweight(userId, dateKey, weightKg)
      );
    }
  }
};
