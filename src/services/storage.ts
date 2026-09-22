import type { 
  UserProfile, 
  Routine, 
  WorkoutSession, 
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
import { hashPassword } from '../utils/cryptoUtils';

export type StorageChangeEvent =
  | { type: 'ROUTINE_SAVED'; routine: Routine }
  | { type: 'ROUTINE_DELETED'; routineId: string }
  | { type: 'WORKOUT_SAVED'; session: WorkoutSession }
  | { type: 'BODYWEIGHT_LOGGED'; weightKg: number; date: string }
  | { type: 'CUSTOM_EXERCISE_ADDED'; exercise: ExerciseDefinition }
  | { type: 'CUSTOM_CARDIO_ADDED'; cardio: CardioDefinition };

export type StorageChangeListener = (event: StorageChangeEvent) => void;

const STORAGE_KEYS = {
  CURRENT_USER: 'agon_current_user',
  USERS: 'agon_users_list',
  ROUTINES: 'agon_routines',
  CUSTOM_EXERCISES: 'agon_custom_exercises',
  CUSTOM_CARDIOS: 'agon_custom_cardios',
  WORKOUT_SESSIONS: 'agon_workout_sessions',
  BODYWEIGHT_LOGS: 'agon_bodyweight_logs',
  EXERCISE_HISTORY: 'agon_exercise_history',
  CARDIO_HISTORY: 'agon_cardio_history'
};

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

export class AgonStorageService {
  // --- GERENCIAMENTO DE EVENTOS REATIVOS (AUTOSAVE) ---
  private static listeners: Set<StorageChangeListener> = new Set();

  static subscribe(listener: StorageChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private static notify(event: StorageChangeEvent) {
    this.listeners.forEach(fn => {
      try {
        fn(event);
      } catch (err) {
        console.error('Storage listener error:', err);
      }
    });
  }

  // --- INICIALIZAÇÃO ---
  static initializeDefaults() {
    if (!localStorage.getItem(STORAGE_KEYS.ROUTINES)) {
      localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(PRELOADED_ROUTINE_TEMPLATES));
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

    // Aplica hash criptográfico seguro (SHA-256 com salt) se ainda não for um hash
    const passwordHash = passwordPlainOrHash.startsWith('agon_') || passwordPlainOrHash.length === 64
      ? passwordPlainOrHash
      : await hashPassword(passwordPlainOrHash);

    users.push({ ...newUser, passwordHash });
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    if (autoLogin) {
      this.setCurrentUser(newUser);
    }
    return newUser;
  }

  static async loginUser(email: string, passwordPlain: string): Promise<UserProfile> {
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
    this.notify({ type: 'ROUTINE_SAVED', routine });
    return routines;
  }

  static setActiveRoutine(routineId: string) {
    const routines = this.getRoutines().map(r => ({
      ...r,
      isActive: r.id === routineId
    }));
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
    const active = routines.find(r => r.id === routineId);
    if (active) {
      this.notify({ type: 'ROUTINE_SAVED', routine: active });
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
    this.notify({ type: 'ROUTINE_DELETED', routineId });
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
    this.notify({ type: 'CUSTOM_EXERCISE_ADDED', exercise: newEx });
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
    this.notify({ type: 'CUSTOM_CARDIO_ADDED', cardio: newCardio });
    return newCardio;
  }

  // --- SESSÕES DE TREINO & HISTÓRICO ---
  static getWorkoutSessions(): WorkoutSession[] {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_SESSIONS);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  static saveWorkoutSession(session: WorkoutSession): WorkoutSession {
    const sessions = this.getWorkoutSessions();
    sessions.unshift(session); // mais recente primeiro
    localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(sessions));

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

    // Verificar se virou a semana desde a última atualização
    if (user.currentWeekNumber !== workoutWeek || user.currentYear !== workoutYear) {
      // Se na semana anterior o usuário teve mais de 2 faltas (ou treinou menos de 5 dias), o streak zera
      if (user.missesThisWeek > 2) {
        user.currentStreakDays = 0;
      }
      user.missesThisWeek = 0;
      user.currentWeekNumber = workoutWeek;
      user.currentYear = workoutYear;
    }

    // Se já treinou hoje, não incrementa o streak duas vezes no mesmo dia
    if (user.lastWorkoutDate !== workoutDateKey) {
      user.currentStreakDays += 1;
      if (user.currentStreakDays > user.highestStreakDays) {
        user.highestStreakDays = user.currentStreakDays;
      }
      user.lastWorkoutDate = workoutDateKey;
    }

    this.setCurrentUser(user);
  }

  // Calcular status do streak e escudos de folga para a semana atual
  static getStreakStatus(): {
    currentStreakDays: number;
    highestStreakDays: number;
    shieldsRemaining: number; // 2 - missesThisWeek (max 2)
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

    // Dias passados na semana que não foram treinados = faltas acumuladas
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
    this.notify({ type: 'BODYWEIGHT_LOGGED', weightKg, date: dateKey });
  }

  static getBodyweightLogs(): { date: string; weightKg: number }[] {
    const raw = localStorage.getItem(STORAGE_KEYS.BODYWEIGHT_LOGS);
    return raw ? JSON.parse(raw) : [];
  }

  // --- CÁLCULO DE TONELAGEM & MÉTRICAS (Diária, Semanal, Mensal) ---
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
    const startOfWeek = getStartOfWeek(now);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let dailyVolumeKg = 0;
    let weeklyVolumeKg = 0;
    let monthlyVolumeKg = 0;
    let totalAllTimeVolumeKg = 0;

    const dailyMap = new Map<string, number>();

    // Inicializar os últimos 7 dias com 0
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dailyMap.set(formatDateKey(d), 0);
    }

    for (const session of sessions) {
      const vol = session.totalVolumeKg || 0;
      totalAllTimeVolumeKg += vol;

      const sDate = new Date(session.date + 'T12:00:00');
      if (session.date === todayKey) {
        dailyVolumeKg += vol;
      }
      if (sDate >= startOfWeek) {
        weeklyVolumeKg += vol;
      }
      if (sDate >= startOfMonth) {
        monthlyVolumeKg += vol;
      }

      if (dailyMap.has(session.date)) {
        dailyMap.set(session.date, (dailyMap.get(session.date) || 0) + vol);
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

    // Semanas recentes (últimas 4 semanas)
    const recentWeeklyTrends = [
      { weekLabel: 'Sem -3', volumeKg: 0 },
      { weekLabel: 'Sem -2', volumeKg: 0 },
      { weekLabel: 'Semana Passada', volumeKg: 0 },
      { weekLabel: 'Esta Semana', volumeKg: weeklyVolumeKg }
    ];

    // Meses recentes (últimos 3 meses)
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const recentMonthlyTrends = [
      { monthLabel: monthNames[(now.getMonth() - 2 + 12) % 12], volumeKg: 0 },
      { monthLabel: monthNames[(now.getMonth() - 1 + 12) % 12], volumeKg: 0 },
      { monthLabel: monthNames[now.getMonth()], volumeKg: monthlyVolumeKg }
    ];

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

    // Calcular score de intensidade normalizado (0 a 1) para o heatmap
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
      version: '1.0.0',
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
      if (data.routines) localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(data.routines));
      if (data.workoutSessions) localStorage.setItem(STORAGE_KEYS.WORKOUT_SESSIONS, JSON.stringify(data.workoutSessions));
      if (data.bodyweightLogs) localStorage.setItem(STORAGE_KEYS.BODYWEIGHT_LOGS, JSON.stringify(data.bodyweightLogs));
      return true;
    } catch (e) {
      console.error('Falha ao importar backup:', e);
      return false;
    }
  }
}
