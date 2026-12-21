import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AgonStorageService,
  formatDateKey,
  formatRelativeDate,
  getISOWeekNumber,
  getStartOfWeek
} from './storage';
import { AgonCloudSync } from './supabaseClient';
import { AgonIndexedDB } from './indexedDb';
import type { Routine, WorkoutSession } from '../types';

beforeEach(() => {
  vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
});

describe('Date helpers', () => {
  it('formats date keys as YYYY-MM-DD', () => {
    const d = new Date(2026, 9, 5); // Oct 5, 2026
    expect(formatDateKey(d)).toBe('2026-10-05');
  });

  it('formats relative dates for today, yesterday, past, and empty', () => {
    expect(formatRelativeDate(undefined)).toBe('Ainda não realizado');
    expect(formatRelativeDate(formatDateKey(new Date()))).toBe('Treinado hoje');

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(formatRelativeDate(formatDateKey(yesterday))).toBe('Treinado ontem');

    expect(formatRelativeDate('2026-05-14')).toBe('Último: 14/05');
  });

  it('computes ISO week number and Monday start of week', () => {
    const wed = new Date(2026, 11, 9); // Wed Dec 9, 2026
    const iso = getISOWeekNumber(wed);
    expect(iso.year).toBe(2026);
    expect(iso.week).toBeGreaterThan(45);

    const monday = getStartOfWeek(wed);
    expect(monday.getDay()).toBe(1);
    expect(monday.getHours()).toBe(0);
  });
});

describe('AgonStorageService', () => {
  it('manages light/dark theme and syncs document attributes', () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="#FFFFFF">' +
      '<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: dark)">' +
      '<meta name="color-scheme" content="light dark">';
    expect(AgonStorageService.getTheme()).toBe('light');

    AgonStorageService.setTheme('dark');
    expect(AgonStorageService.getTheme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      expect(meta.getAttribute('content')).toBe('#09090B');
    });

    AgonStorageService.setTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe('only light');
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      expect(meta.getAttribute('content')).toBe('#FFFFFF');
    });
  });

  it('defaults to light theme in standalone PWA mode and allows explicit dark/light selection', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="only light">';
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query === '(display-mode: standalone)',
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    })) as typeof window.matchMedia;

    try {
      localStorage.removeItem('agon_theme');
      expect(AgonStorageService.getTheme()).toBe('light');

      AgonStorageService.setTheme('dark');
      expect(AgonStorageService.getTheme()).toBe('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#09090B');

      AgonStorageService.setTheme('light');
      expect(AgonStorageService.getTheme()).toBe('light');
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#FFFFFF');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('registers, logs in, rejects invalid credentials, and logs out users', () => {
    const user = AgonStorageService.registerUser('Lucas', 'Lucas@Agon.app', 'secret123');
    expect(user.email).toBe('lucas@agon.app');
    expect(AgonStorageService.getCurrentUser()?.name).toBe('Lucas');

    expect(() => AgonStorageService.registerUser('Outro', 'lucas@agon.app', '123')).toThrow();

    AgonStorageService.logoutUser();
    expect(AgonStorageService.getCurrentUser()).toBeNull();

    expect(() => AgonStorageService.loginUser('lucas@agon.app', 'wrong')).toThrow();

    const logged = AgonStorageService.loginUser('lucas@agon.app', 'secret123');
    expect(logged.id).toBe(user.id);
  });

  it('creates, activates, updates, and deletes routines', () => {
    AgonStorageService.initializeDefaults();
    const initial = AgonStorageService.getRoutines();
    expect(initial.length).toBeGreaterThan(0);

    const custom = {
      id: 'r_custom',
      name: 'Upper Lower',
      days: [{ id: 'd1', name: 'Upper', exercises: [], cardios: [] }],
      isActive: false,
      createdAt: new Date().toISOString()
    };

    AgonStorageService.saveRoutine(custom);
    AgonStorageService.setActiveRoutine('r_custom');
    expect(AgonStorageService.getActiveRoutine()?.id).toBe('r_custom');

    const afterDelete = AgonStorageService.deleteRoutine('r_custom');
    expect(afterDelete.some(r => r.id === 'r_custom')).toBe(false);
    expect(afterDelete.some(r => r.isActive)).toBe(true);
  });

  it('saves workout sessions, updates streak, computes volume, muscle map, and last performance', () => {
    AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const todayKey = formatDateKey(new Date());

    const session: WorkoutSession = {
      id: 'sess_1',
      userId: 'u1',
      routineDayId: 'day_a',
      dayName: 'Peito & Tríceps',
      date: todayKey,
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 1800,
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          exerciseName: 'Supino Reto',
          primaryMuscles: ['chest'],
          sets: [
            { setNumber: 0, reps: 12, weightKg: 30, completed: true, isWarmup: true },
            { setNumber: 1, reps: 10, weightKg: 60, completed: true, isWarmup: false },
            { setNumber: 2, reps: 8, weightKg: 70, completed: true, isWarmup: false }
          ]
        }
      ],
      cardios: [],
      totalVolumeKg: 30 * 12 + 60 * 10 + 70 * 8,
      userBodyweightKg: 78.5
    };

    AgonStorageService.saveWorkoutSession(session);

    const perf = AgonStorageService.getLastExercisePerformance('supino-reto-barra');
    expect(perf).not.toBeNull();
    expect(perf?.bestWeightKg).toBe(70);
    expect(perf?.bestReps).toBe(8);

    const daySess = AgonStorageService.getLastDaySession('day_a');
    expect(daySess?.id).toBe('sess_1');

    const metrics = AgonStorageService.getVolumeMetrics();
    expect(metrics.dailyVolumeKg).toBe(session.totalVolumeKg);
    expect(metrics.weeklyVolumeKg).toBe(session.totalVolumeKg);
    expect(metrics.monthlyVolumeKg).toBe(session.totalVolumeKg);

    const fatigue = AgonStorageService.getMuscleFatigueMap('today');
    expect(fatigue.chest.totalSets).toBe(3);
    expect(fatigue.chest.intensityScore).toBe(1);

    const streak = AgonStorageService.getStreakStatus();
    expect(streak.currentStreakDays).toBe(1);
    expect(streak.daysTrainedThisWeek).toBeGreaterThanOrEqual(1);

    const bw = AgonStorageService.getBodyweightLogs();
    expect(bw[0].weightKg).toBe(78.5);
  });

  it('adds custom exercises/cardios and exports/imports JSON backups', () => {
    const ex = AgonStorageService.addCustomExercise({
      name: 'Remada Cavalinho',
      category: 'costas',
      primaryMuscles: ['lats'],
      defaultSets: 4,
      defaultReps: 10
    });
    expect(AgonStorageService.getAllExercises().some(e => e.id === ex.id)).toBe(true);

    const cardio = AgonStorageService.addCustomCardio({
      name: 'Escada Rápida',
      type: 'escada',
      defaultDurationMinutes: 20,
      defaultIntensity: 'intenso'
    });
    expect(AgonStorageService.getAllCardios().some(c => c.id === cardio.id)).toBe(true);

    AgonStorageService.logBodyweight(80, '2026-12-01');
    const json = AgonStorageService.exportDataJSON();
    localStorage.clear();

    expect(AgonStorageService.importDataJSON(json)).toBe(true);
    expect(AgonStorageService.getBodyweightLogs()).toHaveLength(1);
    expect(AgonStorageService.importDataJSON('{invalid')).toBe(false);
  });

  it('imports Hevy CSV completely: creates routine, registers custom exercises, recalculates streak, and stays idempotent', () => {
    AgonStorageService.registerUser('Abner', 'hevy@agon.app', '123456');
    const csv = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Push","14 Dec 2026, 10:00","14 Dec 2026, 10:50","Strong","Custom Pec Fly",,,0,normal,50,12,,,8',
      '"Pull","15 Dec 2026, 10:00","15 Dec 2026, 10:50",,"Single-Arm Landmine Row",,,0,normal,60,10,,,9',
      '"Legs","16 Dec 2026, 10:00","16 Dec 2026, 10:50",,"Single-Leg Calf Press",,,0,failure,80,15,,,10',
      '"Push","17 Dec 2026, 10:00","17 Dec 2026, 10:50",,"Custom Pec Fly",,,0,normal,55,10,,,8.5',
      '"Pull","18 Dec 2026, 10:00","18 Dec 2026, 10:50",,"Single-Arm Landmine Row",,,0,normal,65,10,,,9'
    ].join('\n');

    const first = AgonStorageService.importDataCSV(csv);
    expect(first.ok).toBe(true);
    expect(first.format).toBe('hevy');
    expect(first.importedCount).toBe(5);
    expect(first.createdRoutineDays).toBe(3);
    expect(first.addedExercisesCount).toBe(3);
    expect(first.currentStreakDays).toBe(5);

    // Routine reconstructed with 3 days
    const importedRoutine = AgonStorageService.getRoutines().find((r) => r.id === 'routine_imported_hevy');
    expect(importedRoutine).toBeDefined();
    expect(importedRoutine!.days.map((d) => d.name).sort()).toEqual(['Legs', 'Pull', 'Push']);

    // Custom exercises saved with inferred muscles
    const calfEx = AgonStorageService.getCustomExercises().find((e) => e.name === 'Single-Leg Calf Press');
    expect(calfEx?.primaryMuscles).toEqual(['calves']);
    const rowEx = AgonStorageService.getCustomExercises().find((e) => e.name === 'Single-Arm Landmine Row');
    expect(rowEx?.primaryMuscles).toEqual(['lats']);

    // Streak updated on user profile
    const user = AgonStorageService.getCurrentUser()!;
    expect(user.currentStreakDays).toBe(5);
    expect(user.highestStreakDays).toBe(5);
    expect(user.lastWorkoutDate).toBe('2026-12-18');

    // Re-importing the same CSV is idempotent (no duplicate sessions, days, or custom exercises)
    const second = AgonStorageService.importDataCSV(csv);
    expect(second.ok).toBe(true);
    expect(second.importedCount).toBe(0);
    expect(second.createdRoutineDays).toBe(0);
    expect(second.addedExercisesCount).toBe(0);
  });

  it('translates previously imported Spanish exercises on demand into the selected Agon language', () => {
    AgonStorageService.registerUser('Abner', 'es@agon.app', '123456');
    AgonStorageService.setLanguage('es-ES');

    // Simulate legacy Spanish data saved before conversion
    const legacySession = {
      id: 'sess_es_1',
      userId: 'u1',
      routineId: 'routine_es',
      routineDayId: 'day_es',
      dayName: 'Empuje',
      date: '2026-12-19',
      startTime: '2026-12-19T10:00:00.000Z',
      endTime: '2026-12-19T10:45:00.000Z',
      durationSeconds: 2700,
      totalVolumeKg: 800,
      exercises: [
        {
          exerciseId: 'import_press-de-banca-barra',
          exerciseName: 'Press de Banca (Barra)',
          primaryMuscles: ['chest' as const],
          sets: [{ setNumber: 1, reps: 10, weightKg: 80, completed: true }]
        }
      ],
      cardios: []
    };
    localStorage.setItem('agon_workout_sessions', JSON.stringify([legacySession]));

    // User switches Agon to PT-BR — data stays untouched until explicit action
    AgonStorageService.setLanguage('pt-BR');
    expect(AgonStorageService.getWorkoutSessions()[0].exercises[0].exerciseName).toBe('Press de Banca (Barra)');

    // Trigger on-demand translation
    const result = AgonStorageService.translateImportedExercisesToCurrentLanguage();
    expect(result.updatedSessionsCount).toBe(1);
    expect(result.updatedExercisesCount).toBeGreaterThanOrEqual(1);
    const updatedEx = AgonStorageService.getWorkoutSessions()[0].exercises[0];
    expect(updatedEx.exerciseId).toBe('supino-reto-barra');
    expect(updatedEx.exerciseName).toBe('Supino Reto com Barra');

    // User switches to EN-US and translates again
    AgonStorageService.setLanguage('en-US');
    AgonStorageService.translateImportedExercisesToCurrentLanguage();
    expect(AgonStorageService.getWorkoutSessions()[0].exercises[0].exerciseName).toBe('Barbell Bench Press');
  });

  it('queues failed cloud writes offline, flushes them later, and deletes account cleanly', async () => {
    const user = AgonStorageService.registerUser('Abner', 'offline@agon.app', '123456');
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(true);
    const pushBwSpy = vi.spyOn(AgonCloudSync, 'pushBodyweight').mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const deleteCloudSpy = vi.spyOn(AgonCloudSync, 'deleteAccount').mockResolvedValue(true);

    AgonStorageService.logBodyweight(81.5, '2026-12-20');
    await Promise.resolve();
    await Promise.resolve();

    expect(AgonStorageService.getPendingSyncQueue().length).toBeGreaterThanOrEqual(1);

    const flushed = await AgonStorageService.flushPendingSyncQueue();
    expect(flushed).toBeGreaterThanOrEqual(1);
    expect(AgonStorageService.getPendingSyncQueue()).toHaveLength(0);
    expect(pushBwSpy).toHaveBeenCalledTimes(2);

    const deleted = await AgonStorageService.deleteCurrentAccountAsync();
    expect(deleted).toBe(true);
    expect(deleteCloudSpy).toHaveBeenCalledWith(user.id);
    expect(AgonStorageService.getCurrentUser()).toBeNull();
  });

  it('hydrates from IndexedDB and merges offline-only data with Supabase cloud without data loss', async () => {
    const user = AgonStorageService.registerUser('Abner', 'hydrate@agon.app', '123456');
    const localRoutine: Routine = {
      id: 'r_local_offline',
      name: 'Offline Split',
      isActive: true,
      days: [],
      createdAt: '2026-12-19T00:00:00.000Z',
    };
    const remoteRoutine: Routine = {
      id: 'r_remote_cloud',
      name: 'Cloud Split',
      isActive: false,
      days: [],
      createdAt: '2026-12-18T00:00:00.000Z',
    };
    const localSession: WorkoutSession = {
      id: 's_local_1',
      userId: user.id,
      routineId: localRoutine.id,
      routineDayId: 'd1',
      dayName: 'Push',
      date: '2026-12-20',
      startTime: '2026-12-20T10:00:00.000Z',
      endTime: '2026-12-20T10:45:00.000Z',
      durationSeconds: 2700,
      exercises: [],
      cardios: [],
      totalVolumeKg: 500,
    };
    const remoteSession: WorkoutSession = {
      ...localSession,
      id: 's_remote_1',
      date: '2026-12-18',
      startTime: '2026-12-18T10:00:00.000Z',
    };

    await AgonIndexedDB.putAll('routines', [localRoutine]);
    await AgonIndexedDB.putAll('sessions', [localSession]);
    await AgonIndexedDB.putAll('bodyweight', [{ date: '2026-12-20', weightKg: 80.5 }]);
    await AgonIndexedDB.putAll('custom_exercises', []);
    await AgonIndexedDB.putAll('custom_cardios', []);
    await AgonIndexedDB.setMeta('theme', 'dark');

    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(true);
    vi.spyOn(AgonCloudSync, 'pushUserProfile').mockResolvedValue(true);
    const pushRoutineSpy = vi.spyOn(AgonCloudSync, 'pushRoutine').mockResolvedValue(true);
    const pushSessionSpy = vi.spyOn(AgonCloudSync, 'pushWorkoutSession').mockResolvedValue(true);
    const pushBwSpy = vi.spyOn(AgonCloudSync, 'pushBodyweight').mockResolvedValue(true);
    vi.spyOn(AgonCloudSync, 'pullAllUserData').mockResolvedValue({
      routines: [remoteRoutine],
      sessions: [remoteSession],
      bodyweightLogs: [{ date: '2026-12-18', weightKg: 81.0 }],
    });

    (AgonStorageService as unknown as { isHydrated: boolean }).isHydrated = false;
    const onHydrated = vi.fn();
    await AgonStorageService.hydrateFromDatabase(onHydrated);

    expect(onHydrated).toHaveBeenCalledTimes(1);
    expect(AgonStorageService.getRoutines().map((r) => r.id).sort()).toEqual([
      'r_local_offline',
      'r_remote_cloud',
    ]);
    expect(AgonStorageService.getWorkoutSessions().map((s) => s.id)).toEqual([
      's_local_1',
      's_remote_1',
    ]);
    expect(AgonStorageService.getBodyweightLogs()).toHaveLength(2);
    expect(pushRoutineSpy).toHaveBeenCalledWith(user.id, localRoutine);
    expect(pushSessionSpy).toHaveBeenCalledWith(localSession);
    expect(pushBwSpy).toHaveBeenCalledWith(user.id, '2026-12-20', 80.5);

    const synced = await AgonStorageService.syncAllToCloud();
    expect(synced).toBe(true);
  });

  it('rejects oversized or malformed JSON/CSV imports safely', () => {
    const oversized = 'a'.repeat(5 * 1024 * 1024 + 10);
    expect(AgonStorageService.importDataCSV(oversized).ok).toBe(false);
    expect(AgonStorageService.importDataJSON(oversized)).toBe(false);
    expect(AgonStorageService.importDataJSON('[]')).toBe(false);
  });
});
