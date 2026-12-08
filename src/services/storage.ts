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

const STORAGE_KEYS = {
  CURRENT_USER: 'agon_current_user',
  USERS: 'agon_users_list',
  ROUTINES: 'agon_routines',
  CUSTOM_EXERCISES: 'agon_custom_exercises',
  CUSTOM_CARDIOS: 'agon_custom_cardios',
  WORKOUT_SESSIONS: 'agon_workout_sessions',
  BODYWEIGHT_LOGS: 'agon_bodyweight_logs',
  THEME: 'agon_theme_mode'
};

export type ThemeMode = 'light' | 'dark';

// Helper para calcular o número da semana ISO (Segunda a Domingo)
export function getISOWeekNumber(d: Date): { week: number; year: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { week: weekNo, year: date.getUTCFullYear() };
}

// Obter início da semana atual (Segunda-feira 00:00:00)
export function getStartOfWeek(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1) - day; // Segunda-feira como dia 1
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

// Formatar data YYYY-MM-DD
export function formatDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Formatar data relativa legível (ex: "Hoje", "Ontem", "24/10")
export function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return 'Ainda não realizado';
  const todayKey = formatDateKey(new Date());
  if (dateStr === todayKey) return 'Treinado hoje';

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === formatDateKey(yesterday)) return 'Treinado ontem';

  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `Último: ${parts[2]}/${parts[1]}`;
  }
  return dateStr;
}

export class AgonStorageService {
  private static isHydrated = false;

  // --- TEMA (LIGHT / DARK) ---
  static getTheme(): ThemeMode {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  }

  static setTheme(theme: ThemeMode) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    document.documentElement.setAttribute('data-theme', theme);
    void AgonIndexedDB.setMeta('theme', theme);
  }

  static applySavedTheme() {
    const theme = this.getTheme();
    document.documentElement.setAttribute('data-theme', theme);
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
        document.documentElement.setAttribute('data-theme', idbTheme);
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

      // 2. Sincronizar com Supabase Cloud se configurado
      const currentUser = this.getCurrentUser();
      if (currentUser && AgonCloudSync.isConfigured()) {
        const remote = await AgonCloudSync.pullAllUserData(currentUser.id);
        if (remote) {
          if (remote.routines && remote.routines.length > 0) {
            localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(remote.routines));
            await AgonIndexedDB.putAll('routines', remote.routines);
          }
          if (remote.sessions && remote.sessions.length > 0) {
            localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(remote.sessions));
            await AgonIndexedDB.putAll('sessions', remote.sessions);
          }
          if (remote.bodyweightLogs && remote.bodyweightLogs.length > 0) {
            localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(remote.bodyweightLogs));
            await AgonIndexedDB.putAll('bodyweight', remote.bodyweightLogs);
          }
        }
      }

      if (onHydrated) onHydrated();
    } catch {
      // Continua funcionando com cache local
    }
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
    // Remove qualquer mock antigo de demonstração ('local-athlete') para obrigar login real
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (raw) {
      try {
        const user = JSON.parse(raw);
        if (user?.id === 'local-athlete') {
          localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    }
  }

  // --- AUTENTICAÇÃO E PERFIL ---
  static getCurrentUser(): UserProfile | null {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw);
      if (!user || user.id === 'local-athlete') {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        return null;
      }
      return user;
    } catch {
      return null;
    }
  }

  static setCurrentUser(user: UserProfile) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    void AgonIndexedDB.setMeta('currentUser', user);
    void AgonCloudSync.pushUserProfile(user);
  }

  static async registerUser(name: string, email: string, passwordPlainOrHash: string, autoLogin: boolean = false): Promise<UserProfile> {
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const cleanEmail = email.trim().toLowerCase();
    const existing = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const { week, year } = getISOWeekNumber(new Date());
    const newUser: UserProfile = {
      id: 'usr_' + Date.now(),
      email: cleanEmail,
      name: name.trim(),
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
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === passwordHash);
    if (found) {
      const { passwordHash: _, ...profile } = found;
      this.setCurrentUser(profile);
      return profile;
    }

    // Se não encontrou localmente, tenta buscar na nuvem (Supabase)
    if (AgonCloudSync.isConfigured()) {
      const remoteProfile = await AgonCloudSync.fetchUserProfileByEmail(email, passwordHash);
      if (remoteProfile) {
        const userWithAuth = { ...remoteProfile, passwordHash };
        users.push(userWithAuth);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
        void AgonIndexedDB.put('users', userWithAuth);
        this.setCurrentUser(remoteProfile);
        await this.hydrateFromDatabase();
        return remoteProfile;
      }
    }

    throw new Error('Conta não encontrada. Se for seu primeiro acesso aqui, clique em "Criar conta".');
  }

  static loginUser(email: string, passwordHash: string): UserProfile {
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: Array<UserProfile & { passwordHash: string }> = usersRaw ? JSON.parse(usersRaw) : [];

    const cleanEmail = email.trim().toLowerCase();
    const hashed = await hashPassword(passwordPlain);

    // Permite login com senha criptografada (e compatibilidade retroativa temporária)
    const found = users.find(u => 
      u.email.toLowerCase() === cleanEmail && 
      (u.passwordHash === hashed || u.passwordHash === passwordPlain)
    );

    if (!found) {
      throw new Error('E-mail ou senha incorretos.');
    }

    // Se a senha estiver em texto claro herdada, atualiza para o hash criptografado
    if (found.passwordHash === passwordPlain) {
      found.passwordHash = hashed;
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }

    const { passwordHash: _, ...profile } = found;
    this.setCurrentUser(profile);
    return profile;
  }

  static logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    void AgonIndexedDB.setMeta('currentUser', null);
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
      void AgonCloudSync.pushRoutine(user.id, routine);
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
    void AgonCloudSync.deleteRoutineRemote(routineId);
    return routines;
  }

  // --- EXERCÍCIOS E CARDIOS ---
  static getAllExercises(): ExerciseDefinition[] {
    const customRaw = localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES);
    const custom: ExerciseDefinition[] = customRaw ? JSON.parse(customRaw) : [];
    return [...PRELOADED_EXERCISES, ...custom];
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
      void AgonCloudSync.pushCustomExercise(user.id, newEx);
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
    void AgonCloudSync.pushWorkoutSession(session);

    // Atualizar Streak do usuário
    this.updateStreakAfterWorkout(session.date);

    // Se registrou peso corporal, salvar no histórico de pesagem
    if (session.userBodyweightKg && session.userBodyweightKg > 0) {
      this.logBodyweight(session.userBodyweightKg, session.date);
    }

    // Atualizar histórico de exercícios e cardios para servir como novos placeholders
    if (session.exercises) {
      session.exercises.forEach(ex => {
        const completedSets = ex.sets.filter(s => s.completed && (s.weightKg > 0 || s.reps > 0));
        if (completedSets.length > 0) {
          const sets = completedSets.map(s => ({ weightKg: s.weightKg, reps: s.reps }));
          const lastSet = sets[sets.length - 1];
          this.recordExercisePerformance(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            lastWeightKg: lastSet.weightKg,
            lastReps: lastSet.reps,
            sets,
            lastCompletedAt: session.date
          });
        }
      });
    }

    if (session.cardios) {
      session.cardios.forEach(c => {
        if (c.completed) {
          this.recordCardioPerformance(c.cardioId, c.durationMinutes, c.distanceKm || 0);
        }
      });
    }

    this.notify({ type: 'WORKOUT_SAVED', session });
    return session;
  }

  // --- HISTÓRICO DE PERFORMANCE PARA PLACEHOLDERS ---
  static getExerciseHistory(exerciseId: string, exerciseName?: string): { exerciseId: string; lastWeightKg: number; lastReps: number; sets: Array<{ weightKg: number; reps: number }>; lastCompletedAt: string } | null {
    const raw = localStorage.getItem(STORAGE_KEYS.EXERCISE_HISTORY);
    if (raw) {
      try {
        const map = JSON.parse(raw);
        if (map[exerciseId]) return map[exerciseId];
        if (exerciseName) {
          const found = Object.values(map).find((r: any) => r.exerciseId === exerciseId);
          if (found) return found as any;
        }
      } catch {}
    }

    // Fallback: buscar em sessões finalizadas anteriores
    const sessions = this.getWorkoutSessions();
    for (const session of sessions) {
      if (session.exercises) {
        const match = session.exercises.find(e => 
          e.exerciseId === exerciseId || 
          (exerciseName && e.exerciseName.toLowerCase() === exerciseName.toLowerCase())
        );
        if (match) {
          const completedSets = match.sets.filter(s => s.completed && (s.weightKg > 0 || s.reps > 0));
          if (completedSets.length > 0) {
            const sets = completedSets.map(s => ({ weightKg: s.weightKg, reps: s.reps }));
            const lastSet = sets[sets.length - 1];
            const record = {
              exerciseId,
              lastWeightKg: lastSet.weightKg,
              lastReps: lastSet.reps,
              sets,
              lastCompletedAt: session.date
            };
            this.recordExercisePerformance(exerciseId, record);
            return record;
          }
        }
      }
    }

    return null;
  }

  static recordExercisePerformance(exerciseId: string, record: { exerciseId: string; lastWeightKg: number; lastReps: number; sets: Array<{ weightKg: number; reps: number }>; lastCompletedAt: string }) {
    const raw = localStorage.getItem(STORAGE_KEYS.EXERCISE_HISTORY);
    const map = raw ? JSON.parse(raw) : {};
    map[exerciseId] = record;
    localStorage.setItem(STORAGE_KEYS.EXERCISE_HISTORY, JSON.stringify(map));
  }

  static recordCompletedSet(exerciseId: string, setNumber: number, weightKg: number, reps: number) {
    const raw = localStorage.getItem(STORAGE_KEYS.EXERCISE_HISTORY);
    const map = raw ? JSON.parse(raw) : {};
    const existing = map[exerciseId] || {
      exerciseId,
      lastWeightKg: weightKg,
      lastReps: reps,
      sets: [],
      lastCompletedAt: new Date().toISOString()
    };

    const sets = existing.sets ? [...existing.sets] : [];
    sets[setNumber - 1] = { weightKg, reps };

    existing.lastWeightKg = weightKg;
    existing.lastReps = reps;
    existing.sets = sets;
    existing.lastCompletedAt = new Date().toISOString();

    map[exerciseId] = existing;
    localStorage.setItem(STORAGE_KEYS.EXERCISE_HISTORY, JSON.stringify(map));
  }

  static getCardioHistory(cardioId: string, cardioName?: string): { cardioId: string; lastMinutes: number; lastDistanceKm: number; lastCompletedAt: string } | null {
    const raw = localStorage.getItem(STORAGE_KEYS.CARDIO_HISTORY);
    if (raw) {
      try {
        const map = JSON.parse(raw);
        if (map[cardioId]) return map[cardioId];
      } catch {}
    }

    const sessions = this.getWorkoutSessions();
    for (const session of sessions) {
      if (session.cardios) {
        const match = session.cardios.find(c =>
          c.cardioId === cardioId ||
          (cardioName && c.name.toLowerCase() === cardioName.toLowerCase())
        );
        if (match && match.completed) {
          const record = {
            cardioId,
            lastMinutes: match.durationMinutes || 0,
            lastDistanceKm: match.distanceKm || 0,
            lastCompletedAt: session.date
          };
          this.recordCardioPerformance(cardioId, record.lastMinutes, record.lastDistanceKm);
          return record;
        }
      }
    }
    return null;
  }

  static recordCardioPerformance(cardioId: string, minutes: number, distanceKm: number) {
    const raw = localStorage.getItem(STORAGE_KEYS.CARDIO_HISTORY);
    const map = raw ? JSON.parse(raw) : {};
    map[cardioId] = {
      cardioId,
      lastMinutes: minutes,
      lastDistanceKm: distanceKm,
      lastCompletedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.CARDIO_HISTORY, JSON.stringify(map));
  }

  // --- GAMIFICAÇÃO & STREAK (Regra de até 2 faltas por semana) ---
  static updateStreakAfterWorkout(workoutDateKey: string) {
    const user = this.getCurrentUser();
    if (!user) return;

    const workoutDate = new Date(workoutDateKey + 'T12:00:00');
    const { week: workoutWeek, year: workoutYear } = getISOWeekNumber(workoutDate);

    if (user.currentWeekNumber !== workoutWeek || user.currentYear !== workoutYear) {
      if (user.missesThisWeek > 2) {
        user.currentStreakDays = 0;
      }
      user.missesThisWeek = 0;
      user.currentWeekNumber = workoutWeek;
      user.currentYear = workoutYear;
    }

    if (user.lastWorkoutDate !== workoutDateKey) {
      user.currentStreakDays += 1;
      if (user.currentStreakDays > user.highestStreakDays) {
        user.highestStreakDays = user.currentStreakDays;
      }
      user.lastWorkoutDate = workoutDateKey;
    }

    this.setCurrentUser(user);
  }

  static getStreakStatus(): {
    currentStreakDays: number;
    highestStreakDays: number;
    shieldsRemaining: number;
    missesThisWeek: number;
    daysTrainedThisWeek: number;
    weekDaysStatus: { dayName: string; dateKey: string; trained: boolean; isToday: boolean; isPast: boolean }[];
  } {
    const user = this.getCurrentUser();
    const streak = user?.currentStreakDays || 0;
    const highest = user?.highestStreakDays || 0;

    const now = new Date();
    const startOfWeek = getStartOfWeek(now);
    const sessions = this.getWorkoutSessions();

    const weekDaysStatus = [];
    const dayNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    let daysTrainedCount = 0;
    const todayKey = formatDateKey(now);

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      const dateKey = formatDateKey(d);
      const trained = sessions.some(s => s.date === dateKey);
      if (trained) daysTrainedCount++;

      const isToday = dateKey === todayKey;
      const isPast = d.getTime() < new Date().setHours(0, 0, 0, 0);

      weekDaysStatus.push({
        dayName: dayNames[i],
        dateKey,
        trained,
        isToday,
        isPast
      });
    }

    const pastDaysWithoutWorkout = weekDaysStatus.filter(d => d.isPast && !d.trained).length;
    const misses = Math.min(pastDaysWithoutWorkout, 7);
    const shieldsRemaining = Math.max(0, 2 - misses);

    return {
      currentStreakDays: streak,
      highestStreakDays: highest,
      shieldsRemaining,
      missesThisWeek: misses,
      daysTrainedThisWeek: daysTrainedCount,
      weekDaysStatus
    };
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
      void AgonCloudSync.pushBodyweight(user.id, dateKey, weightKg);
    }
  }

  static getBodyweightLogs(): { date: string; weightKg: number }[] {
    const raw = localStorage.getItem(STORAGE_KEYS.BODYWEIGHT_LOGS);
    return raw ? JSON.parse(raw) : [];
  }

  // --- CÁLCULO REAL DE TONELAGEM & MÉTRICAS (Sem mocks!) ---
  static getVolumeMetrics(): {
    dailyVolumeKg: number;
    weeklyVolumeKg: number;
    monthlyVolumeKg: number;
    totalAllTimeVolumeKg: number;
    recentDailyTrends: { date: string; label: string; volumeKg: number }[];
    recentWeeklyTrends: { weekLabel: string; volumeKg: number }[];
    recentMonthlyTrends: { monthLabel: string; volumeKg: number }[];
  } {
    const sessions = this.getWorkoutSessions();
    const now = new Date();
    const todayKey = formatDateKey(now);
    const startOfCurrentWeek = getStartOfWeek(now);
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let dailyVolumeKg = 0;
    let weeklyVolumeKg = 0;
    let monthlyVolumeKg = 0;
    let totalAllTimeVolumeKg = 0;

    const dailyMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dailyMap.set(formatDateKey(d), 0);
    }

    // Semanas reais (últimas 4 semanas)
    const weekRanges: { label: string; start: Date; end: Date; volumeKg: number }[] = [];
    for (let w = 3; w >= 0; w--) {
      const start = new Date(startOfCurrentWeek);
      start.setDate(start.getDate() - w * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const label = w === 0 ? 'Atual' : w === 1 ? 'Passada' : `-${w} sem`;
      weekRanges.push({ label, start, end, volumeKg: 0 });
    }

    // Meses reais (últimos 4 meses)
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const monthBuckets: { key: string; monthLabel: string; volumeKg: number }[] = [];
    for (let m = 3; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthBuckets.push({
        key,
        monthLabel: monthNames[d.getMonth()],
        volumeKg: 0
      });
    }

    for (const session of sessions) {
      const vol = session.totalVolumeKg || 0;
      totalAllTimeVolumeKg += vol;

      const sDate = new Date(session.date + 'T12:00:00');
      if (session.date === todayKey) {
        dailyVolumeKg += vol;
      }
      if (sDate >= startOfCurrentWeek) {
        weeklyVolumeKg += vol;
      }
      if (sDate >= startOfCurrentMonth) {
        monthlyVolumeKg += vol;
      }

      if (dailyMap.has(session.date)) {
        dailyMap.set(session.date, (dailyMap.get(session.date) || 0) + vol);
      }

      for (const wr of weekRanges) {
        if (sDate >= wr.start && sDate < wr.end) {
          wr.volumeKg += vol;
        }
      }

      const monthKey = session.date.slice(0, 7);
      const mb = monthBuckets.find(b => b.key === monthKey);
      if (mb) {
        mb.volumeKg += vol;
      }
    }

    const recentDailyTrends = Array.from(dailyMap.entries()).map(([date, volumeKg]) => {
      const parts = date.split('-');
      return {
        date,
        label: `${parts[2]}/${parts[1]}`,
        volumeKg
      };
    });

    const recentWeeklyTrends = weekRanges.map(w => ({
      weekLabel: w.label,
      volumeKg: w.volumeKg
    }));

    const recentMonthlyTrends = monthBuckets.map(m => ({
      monthLabel: m.monthLabel,
      volumeKg: m.volumeKg
    }));

    return {
      dailyVolumeKg,
      weeklyVolumeKg,
      monthlyVolumeKg,
      totalAllTimeVolumeKg,
      recentDailyTrends,
      recentWeeklyTrends,
      recentMonthlyTrends
    };
  }

  // --- MAPA MUSCULAR 2D & FADIGA/VOLUME DE ATIVAÇÃO ---
  static getMuscleFatigueMap(period: 'today' | 'week' | 'month' = 'week'): Record<MuscleGroup, MuscleFatigueVolume> {
    const sessions = this.getWorkoutSessions();
    const now = new Date();
    const todayKey = formatDateKey(now);
    const startOfWeek = getStartOfWeek(now);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const result: Record<MuscleGroup, MuscleFatigueVolume> = {
      chest: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      front_delts: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      side_delts: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      rear_delts: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      biceps: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      triceps: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      forearms: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      abs: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      obliques: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      traps: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      lats: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      lower_back: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      glutes: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      quads: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      hamstrings: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 },
      calves: { totalSets: 0, totalVolumeKg: 0, lastTrainedDate: '', intensityScore: 0 }
    };

    const filteredSessions = sessions.filter(s => {
      const sDate = new Date(s.date + 'T12:00:00');
      if (period === 'today') return s.date === todayKey;
      if (period === 'week') return sDate >= startOfWeek;
      if (period === 'month') return sDate >= startOfMonth;
      return true;
    });

    for (const session of filteredSessions) {
      for (const ex of session.exercises) {
        const completedSets = ex.sets.filter(s => s.completed);
        const setCount = completedSets.length;
        const exVolume = completedSets.reduce((sum, s) => sum + (s.weightKg * s.reps), 0);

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
    for (const key in result) {
      const m = result[key as MuscleGroup];
      if (m.totalSets > maxSets) maxSets = m.totalSets;
    }

    for (const key in result) {
      const m = result[key as MuscleGroup];
      m.intensityScore = m.totalSets === 0 ? 0 : Math.min(1, Math.max(0.15, m.totalSets / maxSets));
    }

    return result;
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
