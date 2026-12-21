import { PRELOADED_EXERCISES } from '../data/exerciseCatalog';
import { ptExercises } from '../i18n/locales/pt-BR/exercises';
import { enExercises } from '../i18n/locales/en-US/exercises';
import { esExercises } from '../i18n/locales/es-ES/exercises';
import type { SupportedLanguage } from '../i18n/types';
import { AuthRepo } from '../infra/authRepo';
import { PreferencesRepo } from '../infra/preferencesRepo';
import {
  CUSTOM_CARDIOS_STORAGE_KEY,
  CUSTOM_EXERCISES_STORAGE_KEY,
  RoutinesRepo
} from '../infra/routinesRepo';
import { SessionsRepo } from '../infra/sessionsRepo';
import { SyncQueueRepo } from '../infra/syncQueueRepo';
import { AgonCloudSync } from './supabaseClient';
import { computeStreakFromSessions } from './streakEngine';
import {
  buildRoutineFromSessions,
  exportSessionsToAgonCsv,
  exportSessionsToHevyCsv,
  parseCsvWorkoutSessions,
  resolveExerciseMatch
} from '../utils/workoutCsv';

const EXERCISE_NAME_MAPS: Record<SupportedLanguage, Record<string, string>> = {
  'pt-BR': ptExercises,
  'en-US': enExercises,
  'es-ES': esExercises
};

export interface CsvImportSummary {
  ok: boolean;
  importedCount: number;
  format: string;
  emptyFile?: boolean;
  createdRoutineDays?: number;
  addedExercisesCount?: number;
  currentStreakDays?: number;
}

export interface ExerciseTranslationSummary {
  updatedExercisesCount: number;
  updatedSessionsCount: number;
  updatedRoutinesCount: number;
}

/**
 * Application service coordinating JSON/CSV export, Hevy/Agon CSV import
 * (custom exercises, routine reconstruction, streak recalculation), and
 * on-demand localization of previously saved exercises.
 */
export const ImportExportService = {
  exportDataJSON(): string {
    const data = {
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      user: AuthRepo.getCurrentUser(),
      routines: RoutinesRepo.getRoutines(),
      customExercises: localStorage.getItem(CUSTOM_EXERCISES_STORAGE_KEY),
      customCardios: localStorage.getItem(CUSTOM_CARDIOS_STORAGE_KEY),
      workoutSessions: SessionsRepo.getSessions(),
      bodyweightLogs: SessionsRepo.getBodyweightLogs()
    };
    return JSON.stringify(data, null, 2);
  },

  exportDataCSV(): string {
    return exportSessionsToAgonCsv(SessionsRepo.getSessions());
  },

  exportHevyCSV(): string {
    return exportSessionsToHevyCsv(SessionsRepo.getSessions());
  },

  translateImportedExercisesToCurrentLanguage(): ExerciseTranslationSummary {
    const currentLang = PreferencesRepo.getLanguage();
    const nameMap = EXERCISE_NAME_MAPS[currentLang] || ptExercises;

    const resolveLocalized = (exerciseId: string, currentName: string) => {
      const byId = PRELOADED_EXERCISES.find((e) => e.id === exerciseId);
      if (byId) {
        return {
          id: byId.id,
          name: nameMap[byId.id] || byId.name,
          primaryMuscles: byId.primaryMuscles
        };
      }
      const matched = resolveExerciseMatch(currentName, PRELOADED_EXERCISES);
      if (!matched.isNew) {
        return {
          id: matched.id,
          name: nameMap[matched.id] || matched.name,
          primaryMuscles: matched.primaryMuscles
        };
      }
      return null;
    };

    let updatedExercisesCount = 0;
    let updatedSessionsCount = 0;
    const nextSessions = SessionsRepo.getSessions().map((session) => {
      let sessionChanged = false;
      const nextExercises = session.exercises.map((ex) => {
        const target = resolveLocalized(ex.exerciseId, ex.exerciseName);
        if (!target) return ex;
        if (target.id !== ex.exerciseId || target.name !== ex.exerciseName) {
          sessionChanged = true;
          updatedExercisesCount += 1;
          return {
            ...ex,
            exerciseId: target.id,
            exerciseName: target.name,
            primaryMuscles: target.primaryMuscles
          };
        }
        return ex;
      });
      if (sessionChanged) {
        updatedSessionsCount += 1;
        return { ...session, exercises: nextExercises };
      }
      return session;
    });

    if (updatedSessionsCount > 0) {
      SessionsRepo.saveAllSessions(nextSessions);
    }

    let updatedRoutinesCount = 0;
    const nextRoutines = RoutinesRepo.getRoutines().map((routine) => {
      let routineChanged = false;
      const nextDays = routine.days.map((day) => {
        const nextExercises = day.exercises.map((cfg) => {
          const target = resolveLocalized(cfg.exerciseId, cfg.customName || '');
          if (!target) return cfg;
          if (target.id !== cfg.exerciseId || cfg.customName !== target.name) {
            routineChanged = true;
            updatedExercisesCount += 1;
            return {
              ...cfg,
              exerciseId: target.id,
              customName: target.name
            };
          }
          return cfg;
        });
        return { ...day, exercises: nextExercises };
      });
      if (routineChanged) {
        updatedRoutinesCount += 1;
        return { ...routine, days: nextDays };
      }
      return routine;
    });

    if (updatedRoutinesCount > 0) {
      RoutinesRepo.saveAllRoutines(nextRoutines);
    }

    return { updatedExercisesCount, updatedSessionsCount, updatedRoutinesCount };
  },

  importDataCSV(csvText: string): CsvImportSummary {
    try {
      if (!csvText || csvText.length > 5 * 1024 * 1024) {
        return { ok: false, importedCount: 0, format: 'unknown' };
      }
      const user = AuthRepo.getCurrentUser();
      const userId = user?.id || 'anon';
      const allKnownExercises = RoutinesRepo.getAllExercises();
      const currentLang = PreferencesRepo.getLanguage();
      const nameMap = EXERCISE_NAME_MAPS[currentLang] || ptExercises;

      const parsed = parseCsvWorkoutSessions(csvText, userId, allKnownExercises, (id, fallback) =>
        nameMap[id] || fallback
      );
      if (parsed.format === 'unknown') {
        return { ok: false, importedCount: 0, format: parsed.format };
      }
      if (parsed.sessions.length === 0) {
        return { ok: true, importedCount: 0, format: parsed.format, emptyFile: true };
      }

      // 1. Register newly discovered exercises as custom exercises (idempotent)
      const existingCustom = RoutinesRepo.getCustomExercises();
      const knownIds = new Set(allKnownExercises.map((e) => e.id));
      const knownNames = new Set(allKnownExercises.map((e) => e.name.toLowerCase()));
      const newCustomExercises = parsed.discoveredExercises.filter(
        (ex) => !knownIds.has(ex.id) && !knownNames.has(ex.name.toLowerCase())
      );

      if (newCustomExercises.length > 0) {
        RoutinesRepo.saveCustomExercises([...existingCustom, ...newCustomExercises]);
      }

      // 2. Deduplicate and merge workout sessions
      const existing = SessionsRepo.getSessions();
      const existingSignatures = new Set(
        existing.map((s) => `${s.dayName.toLowerCase()}__${s.date}__${s.totalVolumeKg}`)
      );

      const newSessions = parsed.sessions.filter((s) => {
        const sig = `${s.dayName.toLowerCase()}__${s.date}__${s.totalVolumeKg}`;
        if (existingSignatures.has(sig)) return false;
        existingSignatures.add(sig);
        return true;
      });

      const merged = [...newSessions, ...existing].sort((a, b) =>
        b.startTime.localeCompare(a.startTime)
      );

      SessionsRepo.saveAllSessions(merged);
      for (const session of newSessions) {
        SyncQueueRepo.dispatchOrQueue(
          { key: `session:${session.id}`, kind: 'session', session },
          () => AgonCloudSync.pushWorkoutSession(session)
        );
      }

      // 3. Reconstruct/update Routine from imported sessions
      const existingRoutines = RoutinesRepo.getRoutines();
      const { routine, newDaysCount } = buildRoutineFromSessions(
        parsed.sessions,
        parsed.format,
        existingRoutines
      );
      const routineIdx = existingRoutines.findIndex((r) => r.id === routine.id);
      const updatedRoutines =
        routineIdx >= 0
          ? existingRoutines.map((r, i) => (i === routineIdx ? routine : r))
          : [routine, ...existingRoutines];
      RoutinesRepo.saveAllRoutines(updatedRoutines);

      // 4. Recalculate streak across chronological history
      let currentStreak = user?.currentStreakDays || 0;
      if (user && (newSessions.length > 0 || (merged.length > 0 && currentStreak === 0))) {
        const computed = computeStreakFromSessions(user, merged);
        AuthRepo.setCurrentUser(computed.updatedUser);
        currentStreak = computed.currentStreak;
      }

      return {
        ok: true,
        importedCount: newSessions.length,
        format: parsed.format,
        createdRoutineDays: newDaysCount,
        addedExercisesCount: newCustomExercises.length,
        currentStreakDays: currentStreak
      };
    } catch (e) {
      console.error('Falha ao importar planilha CSV:', e);
      return { ok: false, importedCount: 0, format: 'unknown' };
    }
  },

  importDataJSON(jsonStr: string, onAfterRestore?: () => void): boolean {
    try {
      if (!jsonStr || jsonStr.length > 5 * 1024 * 1024) return false;
      const data = JSON.parse(jsonStr);
      if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
      if (data.user && typeof data.user === 'object' && !Array.isArray(data.user)) {
        AuthRepo.setCurrentUser(data.user);
      }
      if (Array.isArray(data.routines)) RoutinesRepo.saveAllRoutines(data.routines);
      if (Array.isArray(data.workoutSessions)) SessionsRepo.saveAllSessions(data.workoutSessions);
      if (Array.isArray(data.bodyweightLogs)) SessionsRepo.saveAllBodyweightLogs(data.bodyweightLogs);
      onAfterRestore?.();
      return true;
    } catch (e) {
      console.error('Falha ao importar backup:', e);
      return false;
    }
  }
};
