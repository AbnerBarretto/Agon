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
  PRELOADED_CARDIOS, 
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

export { formatDateKey, formatRelativeDate, getISOWeekNumber, getStartOfWeek };
export type { StreakStatus, VolumeMetrics };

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
  LANGUAGE: 'agon_language',
  PENDING_SYNC_QUEUE: 'agon_pending_sync_queue'
};

export type PendingSyncOperation =
  | { key: string; kind: 'routine'; userId: string; routine: Routine }
  | { key: string; kind: 'delete_routine'; routineId: string }
  | { key: string; kind: 'session'; session: WorkoutSession }
  | { key: string; kind: 'bodyweight'; userId: string; date: string; weightKg: number }
  | { key: string; kind: 'custom_exercise'; userId: string; exercise: ExerciseDefinition };

export type ThemeMode = 'light' | 'dark';
export type SupportedLanguage = 'pt-BR' | 'en-US' | 'es-ES';

export class AgonStorageService {
  private static isHydrated = false;
  private static hasOnlineListener = false;

  // --- TEMA (LIGHT / DARK) ---
  static getTheme(): ThemeMode {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  }

  static setTheme(theme: ThemeMode) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    this.syncDocumentTheme(theme);
    void AgonIndexedDB.setMeta('theme', theme);
  }

  static applySavedTheme() {
    const theme = this.getTheme();
    this.syncDocumentTheme(theme);
  }

  private static syncDocumentTheme(theme: ThemeMode) {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', theme);
    const schemeValue = theme === 'light' ? 'only light' : 'dark';
    document.documentElement.style.colorScheme = schemeValue;

    const themeColor = theme === 'dark' ? '#09090B' : '#FFFFFF';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', themeColor);
    });
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (schemeMeta) {
      schemeMeta.setAttribute('content', schemeValue);
    }
  }

  // --- IDIOMA (PT-BR / EN-US / ES-ES) ---
  static getLanguage(): SupportedLanguage {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
      if (saved === 'pt-BR' || saved === 'en-US' || saved === 'es-ES') return saved;
    }
    if (typeof navigator !== 'undefined') {
      const navLang = navigator.language?.toLowerCase() || '';
      if (navLang.startsWith('en')) return 'en-US';
      if (navLang.startsWith('es')) return 'es-ES';
    }
    return 'pt-BR';
  }

  static setLanguage(lang: SupportedLanguage) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
    }
    this.syncDocumentLanguage(lang);
    void AgonIndexedDB.setMeta('language', lang);
  }

  static applySavedLanguage() {
    this.syncDocumentLanguage(this.getLanguage());
  }

  private static syncDocumentLanguage(lang: SupportedLanguage) {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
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
        this.syncDocumentTheme(idbTheme);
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

  static getPendingSyncQueue(): PendingSyncOperation[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PENDING_SYNC_QUEUE);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private static savePendingSyncQueue(queue: PendingSyncOperation[]) {
    localStorage.setItem(STORAGE_KEYS.PENDING_SYNC_QUEUE, JSON.stringify(queue));
    void AgonIndexedDB.setMeta('pendingSyncQueue', queue);
  }

  static enqueuePendingSync(op: PendingSyncOperation) {
    const queue = this.getPendingSyncQueue().filter(item => item.key !== op.key);
    queue.push(op);
    this.savePendingSyncQueue(queue);
  }

  private static dispatchOrQueue(op: PendingSyncOperation, pushFn: () => Promise<boolean>) {
    if (!AgonCloudSync.isConfigured()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.enqueuePendingSync(op);
      return;
    }
    void pushFn().then(ok => {
      if (!ok) {
        this.enqueuePendingSync(op);
      }
    }).catch(() => {
      this.enqueuePendingSync(op);
    });
  }

  static async flushPendingSyncQueue(): Promise<number> {
    if (!AgonCloudSync.isConfigured()) return 0;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;

    const queue = this.getPendingSyncQueue();
    if (queue.length === 0) return 0;

    const remaining: PendingSyncOperation[] = [];
    let syncedCount = 0;

    for (const op of queue) {
      let ok = false;
      if (op.kind === 'routine') {
        ok = await AgonCloudSync.pushRoutine(op.userId, op.routine);
      } else if (op.kind === 'delete_routine') {
        ok = await AgonCloudSync.deleteRoutineRemote(op.routineId);
      } else if (op.kind === 'session') {
        ok = await AgonCloudSync.pushWorkoutSession(op.session);
      } else if (op.kind === 'bodyweight') {
        ok = await AgonCloudSync.pushBodyweight(op.userId, op.date, op.weightKg);
      } else if (op.kind === 'custom_exercise') {
        ok = await AgonCloudSync.pushCustomExercise(op.userId, op.exercise);
      }

      if (ok) {
        syncedCount++;
      } else {
        remaining.push(op);
      }
    }

    this.savePendingSyncQueue(remaining);
    return syncedCount;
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

  // --- AUTENTICAÇÃO E PERFIL ---
  static getCurrentUser(): UserProfile | null {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  static setCurrentUser(user: UserProfile) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    void AgonIndexedDB.setMeta('currentUser', user);
    void AgonCloudSync.pushUserProfile(user);
  }

  static async registerUserAsync(name: string, email: string, password: string): Promise<UserProfile> {
    if (AgonCloudSync.isConfigured()) {
      const authProfile = await AgonCloudSync.signUpAuth(name, email, password);
      if (authProfile) {
        const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
        const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];
        const userWithAuth = { ...authProfile, passwordHash: password };
        const filtered = users.filter(u => u.email.toLowerCase() !== authProfile.email.toLowerCase());
        filtered.push(userWithAuth);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(filtered));
        void AgonIndexedDB.put('users', userWithAuth);
        this.setCurrentUser(authProfile);
        void this.syncAllToCloud();
        return authProfile;
      }
    }
    return this.registerUser(name, email, password);
  }

  static registerUser(name: string, email: string, passwordHash: string): UserProfile {
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const { week, year } = getISOWeekNumber(new Date());
    const newUser: UserProfile = {
      id: 'usr_' + Date.now(),
      email: email.toLowerCase(),
      name,
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: week,
      currentYear: year,
      createdAt: new Date().toISOString()
    };

    const userWithAuth = { ...newUser, passwordHash };
    users.push(userWithAuth);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    void AgonIndexedDB.put('users', userWithAuth);
    void AgonCloudSync.pushUserProfile(newUser, passwordHash);
    this.setCurrentUser(newUser);
    return newUser;
  }

  static async loginUserAsync(email: string, passwordHash: string): Promise<UserProfile> {
    // 1. Tenta autenticar direto pelo Supabase Auth (Authentication -> Users)
    if (AgonCloudSync.isConfigured()) {
      try {
        const authProfile = await AgonCloudSync.signInAuth(email, passwordHash);
        if (authProfile) {
          const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
          const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];
          const filtered = users.filter(u => u.email.toLowerCase() !== authProfile.email.toLowerCase());
          const userWithAuth = { ...authProfile, passwordHash };
          filtered.push(userWithAuth);
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(filtered));
          void AgonIndexedDB.put('users', userWithAuth);
          this.setCurrentUser(authProfile);
          this.isHydrated = false;
          await this.hydrateFromDatabase();
          return authProfile;
        }
      } catch (err) {
        // Se for erro explícito de senha ou confirmação de e-mail, propaga
        if (err instanceof Error && (
          err.message.includes('incorretos') ||
          err.message.includes('Confirme seu e-mail')
        )) {
          throw err;
        }
      }
    }

    // 2. Fallback local (modo offline ou conta criada antes do Supabase)
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === passwordHash);
    if (found) {
      const { passwordHash: _, ...profile } = found;
      this.setCurrentUser(profile);
      return profile;
    }

    // 3. Fallback na tabela profiles caso exista lá sem Supabase Auth
    if (AgonCloudSync.isConfigured()) {
      const remoteProfile = await AgonCloudSync.fetchUserProfileByEmail(email, passwordHash);
      if (remoteProfile) {
        const userWithAuth = { ...remoteProfile, passwordHash };
        users.push(userWithAuth);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
        void AgonIndexedDB.put('users', userWithAuth);
        this.setCurrentUser(remoteProfile);
        this.isHydrated = false;
        await this.hydrateFromDatabase();
        return remoteProfile;
      }
    }

    throw new Error('Conta não encontrada. Se for seu primeiro acesso aqui, clique em "Criar conta".');
  }

  static loginUser(email: string, passwordHash: string): UserProfile {
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === passwordHash);
    if (!found) {
      throw new Error('E-mail ou senha incorretos.');
    }

    const { passwordHash: _, ...profile } = found;
    this.setCurrentUser(profile);
    return profile;
  }

  static logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    void AgonIndexedDB.setMeta('currentUser', null);
    void AgonCloudSync.signOutAuth();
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
    localStorage.removeItem(STORAGE_KEYS.PENDING_SYNC_QUEUE);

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
  static getRoutines(): Routine[] {
    const raw = localStorage.getItem(STORAGE_KEYS.ROUTINES);
    if (!raw) {
      this.initializeDefaults();
      return PRELOADED_ROUTINE_TEMPLATES;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return PRELOADED_ROUTINE_TEMPLATES;
    }
  }

  static saveRoutine(routine: Routine): Routine[] {
    const routines = this.getRoutines();
    const index = routines.findIndex(r => r.id === routine.id);
    if (index >= 0) {
      routines[index] = routine;
    } else {
      routines.push(routine);
    }
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
    void AgonIndexedDB.putAll('routines', routines);

    const user = this.getCurrentUser();
    if (user) {
      this.dispatchOrQueue(
        { key: `routine:${routine.id}`, kind: 'routine', userId: user.id, routine },
        () => AgonCloudSync.pushRoutine(user.id, routine)
      );
    }
    return routines;
  }

  static setActiveRoutine(routineId: string) {
    const routines = this.getRoutines().map(r => ({
      ...r,
      isActive: r.id === routineId
    }));
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
    void AgonIndexedDB.putAll('routines', routines);

    const user = this.getCurrentUser();
    if (user) {
      for (const r of routines) {
        void AgonCloudSync.pushRoutine(user.id, r);
      }
    }
  }

  static getActiveRoutine(): Routine | undefined {
    const routines = this.getRoutines();
    return routines.find(r => r.isActive) || routines[0];
  }

  static deleteRoutine(routineId: string): Routine[] {
    const routines = this.getRoutines().filter(r => r.id !== routineId);
    if (routines.length > 0 && !routines.some(r => r.isActive)) {
      routines[0].isActive = true;
    }
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
    void AgonIndexedDB.putAll('routines', routines);
    this.dispatchOrQueue(
      { key: `delete_routine:${routineId}`, kind: 'delete_routine', routineId },
      () => AgonCloudSync.deleteRoutineRemote(routineId)
    );
    return routines;
  }

  // --- EXERCÍCIOS E CARDIOS ---
  static getCustomExercises(): ExerciseDefinition[] {
    const customRaw = localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES);
    return customRaw ? JSON.parse(customRaw) : [];
  }

  static getAllExercises(): ExerciseDefinition[] {
    return [...PRELOADED_EXERCISES, ...this.getCustomExercises()];
  }

  static addCustomExercise(exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>): ExerciseDefinition {
    const customRaw = localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES);
    const custom: ExerciseDefinition[] = customRaw ? JSON.parse(customRaw) : [];
    const newEx: ExerciseDefinition = {
      ...exercise,
      id: 'custom_ex_' + Date.now(),
      isCustom: true
    };
    custom.push(newEx);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(custom));
    void AgonIndexedDB.put('custom_exercises', newEx);

    const user = this.getCurrentUser();
    if (user) {
      this.dispatchOrQueue(
        { key: `custom_exercise:${newEx.id}`, kind: 'custom_exercise', userId: user.id, exercise: newEx },
        () => AgonCloudSync.pushCustomExercise(user.id, newEx)
      );
    }
    return newEx;
  }

  static getAllCardios(): CardioDefinition[] {
    const customRaw = localStorage.getItem(STORAGE_KEYS.CUSTOM_CARDIOS);
    const custom: CardioDefinition[] = customRaw ? JSON.parse(customRaw) : [];
    return [...PRELOADED_CARDIOS, ...custom];
  }

  static addCustomCardio(cardio: Omit<CardioDefinition, 'id' | 'isCustom'>): CardioDefinition {
    const customRaw = localStorage.getItem(STORAGE_KEYS.CUSTOM_CARDIOS);
    const custom: CardioDefinition[] = customRaw ? JSON.parse(customRaw) : [];
    const newCardio: CardioDefinition = {
      ...cardio,
      id: 'custom_cardio_' + Date.now(),
      isCustom: true
    };
    custom.push(newCardio);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_CARDIOS, JSON.stringify(custom));
    void AgonIndexedDB.put('custom_cardios', newCardio);
    return newCardio;
  }

  // --- SESSÕES DE TREINO, MEMÓRIA DE CARGAS & HISTÓRICO ---
  static getWorkoutSessions(): WorkoutSession[] {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_SESSIONS);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  // Busca a última performance real de um exercício (Memória Automática de Carga)
  static getLastExercisePerformance(exerciseId: string): {
    date: string;
    sets: WorkoutSetRecord[];
    bestWeightKg: number;
    bestReps: number;
  } | null {
    const sessions = this.getWorkoutSessions();
    for (const session of sessions) {
      const foundEx = session.exercises.find(e => e.exerciseId === exerciseId);
      if (foundEx && foundEx.sets.length > 0) {
        const completedSets = foundEx.sets.filter(s => s.completed);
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
  }

  // Busca a última sessão realizada de um dia específico da rotina
  static getLastDaySession(routineDayId: string, dayName?: string): WorkoutSession | null {
    const sessions = this.getWorkoutSessions();
    return sessions.find(s =>
      s.routineDayId === routineDayId ||
      (dayName && s.dayName.toLowerCase() === dayName.toLowerCase())
    ) || null;
  }

  static saveWorkoutSession(session: WorkoutSession): WorkoutSession {
    const sessions = this.getWorkoutSessions();
    sessions.unshift(session); // mais recente primeiro
    localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(sessions));
    void AgonIndexedDB.put('sessions', session);
    this.dispatchOrQueue(
      { key: `session:${session.id}`, kind: 'session', session },
      () => AgonCloudSync.pushWorkoutSession(session)
    );

    // Atualizar Streak do usuário
    this.updateStreakAfterWorkout(session.date);

    // Se registrou peso corporal, salvar no histórico de pesagem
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

  // --- PESAGEM CORPORAL (Bodyweight) ---
  static logBodyweight(weightKg: number, dateKey: string = formatDateKey()) {
    const raw = localStorage.getItem(STORAGE_KEYS.BODYWEIGHT_LOGS);
    const logs: { date: string; weightKg: number }[] = raw ? JSON.parse(raw) : [];

    const existingIdx = logs.findIndex(l => l.date === dateKey);
    if (existingIdx >= 0) {
      logs[existingIdx].weightKg = weightKg;
    } else {
      logs.push({ date: dateKey, weightKg });
    }

    logs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(logs));
    void AgonIndexedDB.put('bodyweight', { date: dateKey, weightKg });

    const user = this.getCurrentUser();
    if (user) {
      this.dispatchOrQueue(
        { key: `bodyweight:${user.id}:${dateKey}`, kind: 'bodyweight', userId: user.id, date: dateKey, weightKg },
        () => AgonCloudSync.pushBodyweight(user.id, dateKey, weightKg)
      );
    }
  }

  static getBodyweightLogs(): { date: string; weightKg: number }[] {
    const raw = localStorage.getItem(STORAGE_KEYS.BODYWEIGHT_LOGS);
    return raw ? JSON.parse(raw) : [];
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
