import type { 
  UserProfile, 
  Routine, 
  WorkoutSession, 
  WorkoutSetRecord,
  ExerciseDefinition, 
  CardioDefinition, 
  MuscleGroup, 
  MuscleFatigueVolume 
} from '../types';
import { 
  PRELOADED_EXERCISES, 
  PRELOADED_ROUTINE_TEMPLATES 
} from '../data/exerciseCatalog';
import { AgonIndexedDB } from './indexedDb';
import { AgonCloudSync } from './supabaseClient';
import {
  buildRoutineFromSessions,
  exportSessionsToAgonCsv,
  exportSessionsToHevyCsv,
  parseCsvWorkoutSessions,
  resolveExerciseMatch
} from '../utils/workoutCsv';
import { ptExercises } from '../i18n/locales/pt-BR/exercises';
import { enExercises } from '../i18n/locales/en-US/exercises';
import { esExercises } from '../i18n/locales/es-ES/exercises';
import {
  formatDateKey,
  formatRelativeDate,
  getISOWeekNumber,
  getStartOfWeek
} from './dateUtils';
import {
  applyWorkoutToStreak,
  computeStreakFromSessions,
  computeStreakStatus,
  type StreakStatus
} from './streakEngine';
import {
  computeMuscleFatigueMap,
  computeVolumeMetrics,
  type VolumeMetrics
} from './analyticsEngine';
import {
  SyncQueueRepo,
  type PendingSyncOperation
} from '../infra/syncQueueRepo';
import { RoutinesRepo } from '../infra/routinesRepo';
import { SessionsRepo } from '../infra/sessionsRepo';
import { PreferencesRepo, type ThemeMode } from '../infra/preferencesRepo';
import { AuthRepo } from '../infra/authRepo';
import type { SupportedLanguage } from '../i18n/types';

export { formatDateKey, formatRelativeDate, getISOWeekNumber, getStartOfWeek };
export type { PendingSyncOperation, StreakStatus, SupportedLanguage, ThemeMode, VolumeMetrics };

const EXERCISE_NAME_MAPS: Record<'pt-BR' | 'en-US' | 'es-ES', Record<string, string>> = {
  'pt-BR': ptExercises,
  'en-US': enExercises,
  'es-ES': esExercises
};

const STORAGE_KEYS = {
  CURRENT_USER: 'agon_current_user',
  USERS: 'agon_users_list',
  ROUTINES: 'agon_routines',
  CUSTOM_EXERCISES: 'agon_custom_exercises',
  CUSTOM_CARDIOS: 'agon_custom_cardios',
  WORKOUT_SESSIONS: 'agon_workout_sessions',
  BODYWEIGHT_LOGS: 'agon_bodyweight_logs',
  THEME: 'agon_theme_mode',
  LANGUAGE: 'agon_language'
};

export class AgonStorageService {
  private static isHydrated = false;
  private static hasOnlineListener = false;

  // --- TEMA & IDIOMA (delegado ao PreferencesRepo) ---
  static getTheme(): ThemeMode {
    return PreferencesRepo.getTheme();
  }

  static setTheme(theme: ThemeMode) {
    PreferencesRepo.setTheme(theme);
  }

  static applySavedTheme() {
    PreferencesRepo.applySavedTheme();
  }

  static getLanguage(): SupportedLanguage {
    return PreferencesRepo.getLanguage();
  }

  static setLanguage(lang: SupportedLanguage) {
    PreferencesRepo.setLanguage(lang);
  }

  static applySavedLanguage() {
    PreferencesRepo.applySavedLanguage();
  }

  // --- INICIALIZAÇÃO & HIDRATAÇÃO (INDEXEDDB + SUPABASE) ---
  static initializeDefaults() {
    this.applySavedTheme();
    if (!localStorage.getItem(STORAGE_KEYS.ROUTINES)) {
      localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(PRELOADED_ROUTINE_TEMPLATES));
      void AgonIndexedDB.putAll('routines', PRELOADED_ROUTINE_TEMPLATES);
    }
  }

  static async hydrateFromDatabase(onHydrated?: () => void): Promise<void> {
    if (this.isHydrated) return;
    this.isHydrated = true;

    try {
      // 1. Hidratar do IndexedDB nativo caso exista dados salvos lá
      const [idbRoutines, idbSessions, idbBw, idbCustomEx, idbCustomCardios, idbUser, idbTheme] = await Promise.all([
        AgonIndexedDB.getAll<Routine>('routines'),
        AgonIndexedDB.getAll<WorkoutSession>('sessions'),
        AgonIndexedDB.getAll<{ date: string; weightKg: number }>('bodyweight'),
        AgonIndexedDB.getAll<ExerciseDefinition>('custom_exercises'),
        AgonIndexedDB.getAll<CardioDefinition>('custom_cardios'),
        AgonIndexedDB.getMeta<UserProfile>('currentUser'),
        AgonIndexedDB.getMeta<ThemeMode>('theme')
      ]);

      if (idbTheme === 'light' || idbTheme === 'dark') {
        localStorage.setItem(STORAGE_KEYS.THEME, idbTheme);
        PreferencesRepo.syncDocumentTheme(idbTheme);
      }

      if (idbRoutines.length > 0) {
        localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(idbRoutines));
      } else {
        await AgonIndexedDB.putAll('routines', this.getRoutines());
      }

      if (idbSessions.length > 0) {
        idbSessions.sort((a, b) => new Date(b.startTime || b.date).getTime() - new Date(a.startTime || a.date).getTime());
        localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(idbSessions));
      } else {
        const localSessions = this.getWorkoutSessions();
        if (localSessions.length > 0) await AgonIndexedDB.putAll('sessions', localSessions);
      }

      if (idbBw.length > 0) {
        idbBw.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(idbBw));
      } else {
        const localBw = this.getBodyweightLogs();
        if (localBw.length > 0) await AgonIndexedDB.putAll('bodyweight', localBw);
      }

      if (idbCustomEx.length > 0) {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(idbCustomEx));
      }
      if (idbCustomCardios.length > 0) {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_CARDIOS, JSON.stringify(idbCustomCardios));
      }

      if (idbUser && !this.getCurrentUser()) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(idbUser));
      }

      // Registrar listener automático para sincronizar assim que a internet voltar
      if (typeof window !== 'undefined' && !this.hasOnlineListener) {
        this.hasOnlineListener = true;
        window.addEventListener('online', () => {
          void this.flushPendingSyncQueue().then(() => this.syncAllToCloud());
        });
      }

      // 2. Enviar pendências da fila offline antes de puxar dados da nuvem
      await this.flushPendingSyncQueue();

      // 3. Sincronizar automaticamente com Supabase Cloud (merge sem perder dados offline)
      const currentUser = this.getCurrentUser();
      if (currentUser && AgonCloudSync.isConfigured() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        await AgonCloudSync.pushUserProfile(currentUser);
        const remote = await AgonCloudSync.pullAllUserData(currentUser.id);
        if (remote) {
          // Merge de rotinas (preserva rotinas criadas offline)
          const localRoutines = this.getRoutines();
          const remoteRoutines = remote.routines || [];
          const remoteRoutineIds = new Set(remoteRoutines.map(r => r.id));
          const offlineOnlyRoutines = localRoutines.filter(r => !remoteRoutineIds.has(r.id));
          const mergedRoutines = [...remoteRoutines, ...offlineOnlyRoutines];
          if (mergedRoutines.length > 0) {
            localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(mergedRoutines));
            await AgonIndexedDB.putAll('routines', mergedRoutines);
          }
          for (const r of offlineOnlyRoutines) {
            await AgonCloudSync.pushRoutine(currentUser.id, r);
          }

          // Merge de sessões de treino (preserva treinos feitos offline na academia)
          const localSessions = this.getWorkoutSessions();
          const remoteSessions = remote.sessions || [];
          const remoteSessionIds = new Set(remoteSessions.map(s => s.id));
          const offlineOnlySessions = localSessions.filter(s => !remoteSessionIds.has(s.id));
          const mergedSessions = [...offlineOnlySessions, ...remoteSessions].sort(
            (a, b) => new Date(b.startTime || b.date).getTime() - new Date(a.startTime || a.date).getTime()
          );
          if (mergedSessions.length > 0) {
            localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(mergedSessions));
            await AgonIndexedDB.putAll('sessions', mergedSessions);
          }
          for (const s of offlineOnlySessions) {
            await AgonCloudSync.pushWorkoutSession(s);
          }

          // Merge de peso corporal (preserva pesagens registradas offline)
          const localBw = this.getBodyweightLogs();
          const remoteBw = remote.bodyweightLogs || [];
          const remoteBwDates = new Set(remoteBw.map(b => b.date));
          const offlineOnlyBw = localBw.filter(b => !remoteBwDates.has(b.date));
          const mergedBw = [...remoteBw, ...offlineOnlyBw].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          if (mergedBw.length > 0) {
            localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(mergedBw));
            await AgonIndexedDB.putAll('bodyweight', mergedBw);
          }
          for (const b of offlineOnlyBw) {
            await AgonCloudSync.pushBodyweight(currentUser.id, b.date, b.weightKg);
          }
        }
      }

      if (onHydrated) onHydrated();
    } catch {
      // Continua funcionando com cache local
    }
  }

  // --- FILA DE SINCRONIZAÇÃO OFFLINE (delegado ao SyncQueueRepo) ---
  static getPendingSyncQueue(): PendingSyncOperation[] {
    return SyncQueueRepo.getAll();
  }

  static enqueuePendingSync(op: PendingSyncOperation) {
    SyncQueueRepo.enqueue(op);
  }

  private static dispatchOrQueue(op: PendingSyncOperation, pushFn: () => Promise<boolean>) {
    SyncQueueRepo.dispatchOrQueue(op, pushFn);
  }

  static async flushPendingSyncQueue(): Promise<number> {
    return SyncQueueRepo.flush();
  }

  static async syncAllToCloud(): Promise<boolean> {
    const user = this.getCurrentUser();
    if (!user || !AgonCloudSync.isConfigured()) return false;

    try {
      await AgonCloudSync.pushUserProfile(user);
      const routines = this.getRoutines();
      for (const r of routines) {
        await AgonCloudSync.pushRoutine(user.id, r);
      }
      const sessions = this.getWorkoutSessions();
      for (const s of sessions) {
        await AgonCloudSync.pushWorkoutSession(s);
      }
      const bwLogs = this.getBodyweightLogs();
      for (const b of bwLogs) {
        await AgonCloudSync.pushBodyweight(user.id, b.date, b.weightKg);
      }
      return true;
    } catch {
      return false;
    }
  }

  // --- AUTENTICAÇÃO E PERFIL (delegado ao AuthRepo) ---
  static getCurrentUser(): UserProfile | null {
    return AuthRepo.getCurrentUser();
  }

  static setCurrentUser(user: UserProfile) {
    AuthRepo.setCurrentUser(user);
  }

  static async registerUserAsync(name: string, email: string, password: string): Promise<UserProfile> {
    return AuthRepo.registerAsync(name, email, password, () => {
      void this.syncAllToCloud();
    });
  }

  static registerUser(name: string, email: string, passwordHash: string): UserProfile {
    return AuthRepo.registerLocal(name, email, passwordHash);
  }

  static async loginUserAsync(email: string, passwordHash: string): Promise<UserProfile> {
    return AuthRepo.loginAsync(email, passwordHash, async () => {
      this.isHydrated = false;
      await this.hydrateFromDatabase();
    });
  }

  static loginUser(email: string, passwordHash: string): UserProfile {
    return AuthRepo.loginLocal(email, passwordHash);
  }

  static logoutUser() {
    AuthRepo.logout();
  }

  static async deleteCurrentAccountAsync(): Promise<boolean> {
    const user = this.getCurrentUser();
    let cloudOk = true;
    if (user && AgonCloudSync.isConfigured()) {
      cloudOk = await AgonCloudSync.deleteAccount(user.id);
    }

    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (user && usersRaw) {
      try {
        const users: Array<UserProfile & { passwordHash: string }> = JSON.parse(usersRaw);
        const remaining = users.filter(u => u.id !== user.id && u.email.toLowerCase() !== user.email.toLowerCase());
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(remaining));
        await AgonIndexedDB.putAll('users', remaining);
      } catch {
        localStorage.removeItem(STORAGE_KEYS.USERS);
      }
    }

    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.ROUTINES);
    localStorage.removeItem(STORAGE_KEYS.WORKOUT_SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.BODYWEIGHT_LOGS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOM_EXERCISES);
    localStorage.removeItem(STORAGE_KEYS.CUSTOM_CARDIOS);
    SyncQueueRepo.clear();

    await Promise.all([
      AgonIndexedDB.setMeta('currentUser', null),
      AgonIndexedDB.setMeta('pendingSyncQueue', []),
      AgonIndexedDB.putAll('routines', []),
      AgonIndexedDB.putAll('sessions', []),
      AgonIndexedDB.putAll('bodyweight', []),
      AgonIndexedDB.putAll('custom_exercises', []),
      AgonIndexedDB.putAll('custom_cardios', [])
    ]);

    this.isHydrated = false;
    return cloudOk;
  }

  // --- ROTINAS ---
  // --- ROTINAS & CATÁLOGO (delegado ao RoutinesRepo) ---
  static getRoutines(): Routine[] {
    return RoutinesRepo.getRoutines();
  }

  static saveRoutine(routine: Routine): Routine[] {
    return RoutinesRepo.saveRoutine(routine, this.getCurrentUser()?.id);
  }

  static setActiveRoutine(routineId: string) {
    RoutinesRepo.setActiveRoutine(routineId, this.getCurrentUser()?.id);
  }

  static getActiveRoutine(): Routine | undefined {
    return RoutinesRepo.getActiveRoutine();
  }

  static deleteRoutine(routineId: string): Routine[] {
    return RoutinesRepo.deleteRoutine(routineId);
  }

  // --- EXERCÍCIOS E CARDIOS ---
  static getCustomExercises(): ExerciseDefinition[] {
    return RoutinesRepo.getCustomExercises();
  }

  static getAllExercises(): ExerciseDefinition[] {
    return RoutinesRepo.getAllExercises();
  }

  static addCustomExercise(exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>): ExerciseDefinition {
    return RoutinesRepo.addCustomExercise(exercise, this.getCurrentUser()?.id);
  }

  static getAllCardios(): CardioDefinition[] {
    return RoutinesRepo.getAllCardios();
  }

  static addCustomCardio(cardio: Omit<CardioDefinition, 'id' | 'isCustom'>): CardioDefinition {
    return RoutinesRepo.addCustomCardio(cardio);
  }

  // --- SESSÕES DE TREINO, MEMÓRIA DE CARGAS & HISTÓRICO (delegado ao SessionsRepo) ---
  static getWorkoutSessions(): WorkoutSession[] {
    return SessionsRepo.getSessions();
  }

  static getLastExercisePerformance(exerciseId: string): {
    date: string;
    sets: WorkoutSetRecord[];
    bestWeightKg: number;
    bestReps: number;
  } | null {
    return SessionsRepo.getLastExercisePerformance(exerciseId);
  }

  static getLastDaySession(routineDayId: string, dayName?: string): WorkoutSession | null {
    return SessionsRepo.getLastDaySession(routineDayId, dayName);
  }

  static saveWorkoutSession(session: WorkoutSession): WorkoutSession {
    SessionsRepo.prependSession(session);
    this.updateStreakAfterWorkout(session.date);

    if (session.userBodyweightKg && session.userBodyweightKg > 0) {
      this.logBodyweight(session.userBodyweightKg, session.date);
    }

    return session;
  }

  // --- GAMIFICAÇÃO & STREAK (delegado ao streakEngine.ts) ---
  static updateStreakAfterWorkout(workoutDateKey: string) {
    const user = this.getCurrentUser();
    if (!user) return;
    this.setCurrentUser(applyWorkoutToStreak(user, workoutDateKey));
  }

  static getStreakStatus(lang: SupportedLanguage = 'pt-BR'): StreakStatus {
    return computeStreakStatus(this.getCurrentUser(), this.getWorkoutSessions(), lang);
  }

  // --- PESAGEM CORPORAL (delegado ao SessionsRepo) ---
  static logBodyweight(weightKg: number, dateKey: string = formatDateKey()) {
    SessionsRepo.logBodyweight(weightKg, dateKey, this.getCurrentUser()?.id);
  }

  static getBodyweightLogs(): { date: string; weightKg: number }[] {
    return SessionsRepo.getBodyweightLogs();
  }

  // --- CÁLCULO REAL DE TONELAGEM & MAPA MUSCULAR (delegado ao analyticsEngine.ts) ---
  static getVolumeMetrics(): VolumeMetrics {
    return computeVolumeMetrics(this.getWorkoutSessions());
  }

  static getMuscleFatigueMap(period: 'today' | 'week' | 'month' = 'week'): Record<MuscleGroup, MuscleFatigueVolume> {
    return computeMuscleFatigueMap(this.getWorkoutSessions(), period);
  }

  // --- EXPORTAÇÃO E IMPORTAÇÃO DE BACKUP ---
  static exportDataJSON(): string {
    const data = {
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      user: this.getCurrentUser(),
      routines: this.getRoutines(),
      customExercises: localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES),
      customCardios: localStorage.getItem(STORAGE_KEYS.CUSTOM_CARDIOS),
      workoutSessions: this.getWorkoutSessions(),
      bodyweightLogs: this.getBodyweightLogs()
    };
    return JSON.stringify(data, null, 2);
  }

  static exportDataCSV(): string {
    return exportSessionsToAgonCsv(this.getWorkoutSessions());
  }

  static exportHevyCSV(): string {
    return exportSessionsToHevyCsv(this.getWorkoutSessions());
  }

  static recalculateStreakFromSessions(sessions: WorkoutSession[]): number {
    const user = this.getCurrentUser();
    if (!user) return 0;
    const { updatedUser, currentStreak } = computeStreakFromSessions(user, sessions);
    this.setCurrentUser(updatedUser);
    return currentStreak;
  }

  /**
   * On-demand migration: translates already-saved workout sessions and routines
   * (e.g. imported earlier in Spanish/English) into the currently selected Agon language
   * and links them to official catalog IDs so muscle maps remain accurate.
   */
  static translateImportedExercisesToCurrentLanguage(): {
    updatedExercisesCount: number;
    updatedSessionsCount: number;
    updatedRoutinesCount: number;
  } {
    const currentLang = this.getLanguage();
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
    const sessions = this.getWorkoutSessions();
    const nextSessions = sessions.map((session) => {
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
      localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(nextSessions));
      void AgonIndexedDB.putAll('sessions', nextSessions);
    }

    let updatedRoutinesCount = 0;
    const routines = this.getRoutines();
    const nextRoutines = routines.map((routine) => {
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
      localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(nextRoutines));
      void AgonIndexedDB.putAll('routines', nextRoutines);
    }

    return { updatedExercisesCount, updatedSessionsCount, updatedRoutinesCount };
  }

  static importDataCSV(csvText: string): {
    ok: boolean;
    importedCount: number;
    format: string;
    emptyFile?: boolean;
    createdRoutineDays?: number;
    addedExercisesCount?: number;
    currentStreakDays?: number;
  } {
    try {
      const userId = this.getCurrentUser()?.id || 'anon';
      const allKnownExercises = this.getAllExercises();
      const currentLang = this.getLanguage();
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
      const existingCustom = this.getCustomExercises();
      const knownIds = new Set(allKnownExercises.map((e) => e.id));
      const knownNames = new Set(allKnownExercises.map((e) => e.name.toLowerCase()));
      const newCustomExercises = parsed.discoveredExercises.filter(
        (ex) => !knownIds.has(ex.id) && !knownNames.has(ex.name.toLowerCase())
      );

      if (newCustomExercises.length > 0) {
        const mergedCustom = [...existingCustom, ...newCustomExercises];
        localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(mergedCustom));
        void AgonIndexedDB.putAll('custom_exercises', mergedCustom);
      }

      // 2. Deduplicate and merge workout sessions
      const existing = this.getWorkoutSessions();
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

      localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(merged));
      void AgonIndexedDB.putAll('sessions', merged);
      for (const session of newSessions) {
        this.dispatchOrQueue(
          { key: `session:${session.id}`, kind: 'session', session },
          () => AgonCloudSync.pushWorkoutSession(session)
        );
      }

      // 3. Reconstruct/update Routine from imported sessions
      const existingRoutines = this.getRoutines();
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
      localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(updatedRoutines));
      void AgonIndexedDB.putAll('routines', updatedRoutines);

      // 4. Recalculate streak across chronological history
      const currentStreak =
        newSessions.length > 0 || (merged.length > 0 && (this.getCurrentUser()?.currentStreakDays || 0) === 0)
          ? this.recalculateStreakFromSessions(merged)
          : this.getCurrentUser()?.currentStreakDays || 0;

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
  }

  static importDataJSON(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (data.user) this.setCurrentUser(data.user);
      if (data.routines) {
        localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(data.routines));
        void AgonIndexedDB.putAll('routines', data.routines);
      }
      if (data.workoutSessions) {
        localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(data.workoutSessions));
        void AgonIndexedDB.putAll('sessions', data.workoutSessions);
      }
      if (data.bodyweightLogs) {
        localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(data.bodyweightLogs));
        void AgonIndexedDB.putAll('bodyweight', data.bodyweightLogs);
      }
      void this.syncAllToCloud();
      return true;
    } catch (e) {
      console.error('Falha ao importar backup:', e);
      return false;
    }
  }
}
