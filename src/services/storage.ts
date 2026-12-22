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
import { PRELOADED_ROUTINE_TEMPLATES } from '../data/exerciseCatalog';
import { AgonIndexedDB } from './indexedDb';
import { AgonCloudSync } from './supabaseClient';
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
  ImportExportService,
  type CsvImportSummary,
  type ExerciseTranslationSummary
} from './importExportService';
import {
  SyncQueueRepo,
  type PendingSyncOperation
} from '../infra/syncQueueRepo';
import { RoutinesRepo } from '../infra/routinesRepo';
import { SessionsRepo } from '../infra/sessionsRepo';
import {
  PreferencesRepo,
  type ThemeMode,
  type NotificationPreferences
} from '../infra/preferencesRepo';
import {
  buildStreakReminderPlan,
  computeInAppStreakAlert,
  type InAppStreakAlert,
  type ScheduledReminderPlan
} from './notificationEngine';
import {
  cancelStreakReminders,
  scheduleStreakReminders
} from '../utils/nativeBridge';
import { AuthRepo } from '../infra/authRepo';
import type { SupportedLanguage } from '../i18n/types';

export { formatDateKey, formatRelativeDate, getISOWeekNumber, getStartOfWeek };
export type {
  CsvImportSummary,
  ExerciseTranslationSummary,
  InAppStreakAlert,
  NotificationPreferences,
  PendingSyncOperation,
  ScheduledReminderPlan,
  StreakStatus,
  SupportedLanguage,
  ThemeMode,
  VolumeMetrics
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

  // --- NOTIFICAÇÕES & LEMBRETES DE SEQUÊNCIA ---
  static getNotificationPreferences(): NotificationPreferences {
    return PreferencesRepo.getNotificationPreferences();
  }

  static setNotificationPreferences(prefs: NotificationPreferences) {
    PreferencesRepo.setNotificationPreferences(prefs);
  }

  static getScheduledReminderPlan(lang: SupportedLanguage = this.getLanguage()): ScheduledReminderPlan[] {
    return buildStreakReminderPlan(
      this.getCurrentUser(),
      this.getWorkoutSessions(),
      this.getNotificationPreferences(),
      lang
    );
  }

  static getInAppStreakAlert(lang: SupportedLanguage = this.getLanguage()): InAppStreakAlert | null {
    return computeInAppStreakAlert(
      this.getCurrentUser(),
      this.getWorkoutSessions(),
      this.getNotificationPreferences(),
      lang
    );
  }

  static async syncStreakNotifications(
    options: { requestPermissionIfNeeded?: boolean; lang?: SupportedLanguage } = {}
  ): Promise<boolean> {
    const prefs = this.getNotificationPreferences();
    const user = this.getCurrentUser();
    if (!prefs.enabled || !user) {
      await cancelStreakReminders();
      return false;
    }
    const plan = buildStreakReminderPlan(
      user,
      this.getWorkoutSessions(),
      prefs,
      options.lang ?? this.getLanguage()
    );
    return scheduleStreakReminders(plan, {
      requestPermissionIfNeeded: options.requestPermissionIfNeeded
    });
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
    void cancelStreakReminders();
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

    void this.syncStreakNotifications();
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

  // --- EXPORTAÇÃO E IMPORTAÇÃO (delegado ao ImportExportService) ---
  static exportDataJSON(): string {
    return ImportExportService.exportDataJSON();
  }

  static exportDataCSV(): string {
    return ImportExportService.exportDataCSV();
  }

  static exportHevyCSV(): string {
    return ImportExportService.exportHevyCSV();
  }

  static recalculateStreakFromSessions(sessions: WorkoutSession[]): number {
    const user = this.getCurrentUser();
    if (!user) return 0;
    const { updatedUser, currentStreak } = computeStreakFromSessions(user, sessions);
    this.setCurrentUser(updatedUser);
    return currentStreak;
  }

  static translateImportedExercisesToCurrentLanguage(): ExerciseTranslationSummary {
    return ImportExportService.translateImportedExercisesToCurrentLanguage();
  }

  static importDataCSV(csvText: string): CsvImportSummary {
    return ImportExportService.importDataCSV(csvText);
  }

  static importDataJSON(jsonStr: string): boolean {
    return ImportExportService.importDataJSON(jsonStr, () => {
      void this.syncAllToCloud();
    });
  }
}
