import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { UserProfile, Routine, WorkoutSession, ExerciseDefinition } from '../types';

const CLOUD_CONFIG_KEY = 'agon_supabase_config';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (envUrl && envKey && !envUrl.includes('seu-projeto.supabase.co')) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseRuntimeConfig;
    if (parsed.url && parsed.anonKey) {
      return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveSupabaseConfig(config: SupabaseRuntimeConfig | null) {
  if (!config || !config.url.trim() || !config.anonKey.trim()) {
    localStorage.removeItem(CLOUD_CONFIG_KEY);
    cachedClient = null;
    cachedConfigKey = '';
    return;
  }
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify({
    url: config.url.trim(),
    anonKey: config.anonKey.trim()
  }));
  cachedClient = null;
  cachedConfigKey = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const key = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedConfigKey === key) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true }
    });
    cachedConfigKey = key;
    return cachedClient;
  } catch {
    return null;
  }
}

export class AgonCloudSync {
  static isConfigured(): boolean {
    return getSupabaseClient() !== null;
  }

  static async signUpAuth(name: string, email: string, password: string): Promise<UserProfile | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase.auth.signUp({
      email: email.toLowerCase(),
      password,
      options: {
        data: { name }
      }
    });

    if (error) {
      throw new Error(error.message === 'User already registered'
        ? 'Já existe uma conta cadastrada com este e-mail.'
        : error.message);
    }

    if (!data.user) return null;

    const now = new Date();
    const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((now.getTime() - startOfYear.getTime()) / 86400000) + 1) / 7);

    const profile: UserProfile = {
      id: data.user.id,
      email: (data.user.email || email).toLowerCase(),
      name,
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: week,
      currentYear: now.getUTCFullYear(),
      createdAt: data.user.created_at || new Date().toISOString()
    };

    await this.pushUserProfile(profile);
    return profile;
  }

  static async signInAuth(email: string, password: string): Promise<UserProfile | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password
    });

    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        throw new Error('E-mail ou senha incorretos.');
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new Error('Confirme seu e-mail no link enviado pelo Supabase antes de entrar.');
      }
      throw new Error(error.message);
    }

    if (!data.user) return null;

    // Buscar perfil na tabela profiles ou criar automaticamente a partir do Auth
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (existingProfile) {
      return {
        id: String(existingProfile.id),
        email: String(existingProfile.email || data.user.email || email),
        name: String(existingProfile.name || data.user.user_metadata?.name || 'Atleta'),
        currentStreakDays: Number(existingProfile.current_streak_days || 0),
        highestStreakDays: Number(existingProfile.highest_streak_days || 0),
        missesThisWeek: Number(existingProfile.misses_this_week || 0),
        currentWeekNumber: Number(existingProfile.current_week_number || 1),
        currentYear: Number(existingProfile.current_year || 2026),
        lastWorkoutDate: existingProfile.last_workout_date ? String(existingProfile.last_workout_date) : undefined,
        createdAt: String(existingProfile.created_at || data.user.created_at || new Date().toISOString())
      };
    }

    const fallbackProfile: UserProfile = {
      id: data.user.id,
      email: (data.user.email || email).toLowerCase(),
      name: String(data.user.user_metadata?.name || email.split('@')[0]),
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: 1,
      currentYear: new Date().getUTCFullYear(),
      createdAt: data.user.created_at || new Date().toISOString()
    };

    await this.pushUserProfile(fallbackProfile);
    return fallbackProfile;
  }

  static async signOutAuth(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }

  static async deleteAccount(userId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return true;
    try {
      if (typeof supabase.rpc === 'function') {
        const { error } = await supabase.rpc('delete_user_account');
        if (!error) {
          await this.signOutAuth();
          return true;
        }
      }
      // Fallback caso a função RPC ainda não tenha sido executada no SQL Editor
      await Promise.all([
        supabase.from('workout_sessions').delete().eq('user_id', userId),
        supabase.from('routines').delete().eq('user_id', userId),
        supabase.from('bodyweight_logs').delete().eq('user_id', userId),
        supabase.from('custom_exercises').delete().eq('user_id', userId),
        supabase.from('profiles').delete().eq('id', userId)
      ]);
      await this.signOutAuth();
      return true;
    } catch {
      return false;
    }
  }

  static async pushUserProfile(user: UserProfile, passwordHash?: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const payload: Record<string, unknown> = {
        id: user.id,
        email: user.email,
        name: user.name,
        current_streak_days: user.currentStreakDays,
        highest_streak_days: user.highestStreakDays,
        misses_this_week: user.missesThisWeek,
        current_week_number: user.currentWeekNumber,
        current_year: user.currentYear,
        last_workout_date: user.lastWorkoutDate || null,
        updated_at: new Date().toISOString()
      };
      if (passwordHash) {
        payload.password_hash = passwordHash;
      }
      const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
      if (error) {
        console.error('[Agon Cloud] Erro ao salvar perfil no Supabase:', error.message);
        if (error.message.includes('password_hash')) {
          delete payload.password_hash;
          const retry = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
          if (retry.error) {
            console.error('[Agon Cloud] Erro no retry ao salvar perfil:', retry.error.message);
            return false;
          }
          return true;
        }
        return false;
      }
      return true;
    } catch (err) {
      console.error('[Agon Cloud] Falha de rede ao salvar perfil:', err);
      return false;
    }
  }

  static async pushRoutine(userId: string, routine: Routine): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('routines').upsert({
        id: routine.id,
        user_id: userId,
        name: routine.name,
        description: routine.description || null,
        days: routine.days,
        is_active: !!routine.isActive,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
      return !error;
    } catch {
      return false;
    }
  }

  static async deleteRoutineRemote(routineId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('routines').delete().eq('id', routineId);
      return !error;
    } catch {
      return false;
    }
  }

  static async pushWorkoutSession(session: WorkoutSession): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('workout_sessions').upsert({
        id: session.id,
        user_id: session.userId,
        routine_id: session.routineId || null,
        routine_day_id: session.routineDayId || null,
        routine_name: session.routineName || null,
        day_name: session.dayName,
        date: session.date,
        start_time: session.startTime,
        end_time: session.endTime,
        duration_seconds: session.durationSeconds,
        exercises: session.exercises,
        cardios: session.cardios,
        total_volume_kg: session.totalVolumeKg,
        user_bodyweight_kg: session.userBodyweightKg || null,
        notes: session.notes || null
      }, { onConflict: 'id' });
      return !error;
    } catch {
      return false;
    }
  }

  static async pushBodyweight(userId: string, date: string, weightKg: number): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('bodyweight_logs').upsert({
        id: `${userId}_${date}`,
        user_id: userId,
        date,
        weight_kg: weightKg
      }, { onConflict: 'id' });
      return !error;
    } catch {
      return false;
    }
  }

  static async pushCustomExercise(userId: string, ex: ExerciseDefinition): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    try {
      const { error } = await supabase.from('custom_exercises').upsert({
        id: ex.id,
        user_id: userId,
        name: ex.name,
        primary_muscles: ex.primaryMuscles,
        secondary_muscles: ex.secondaryMuscles || [],
        category: ex.category,
        equipment: ex.equipment || null,
        default_sets: ex.defaultSets,
        default_reps: ex.defaultReps
      }, { onConflict: 'id' });
      return !error;
    } catch {
      return false;
    }
  }

  static async fetchUserProfileByEmail(email: string, passwordHash: string): Promise<UserProfile | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email.toLowerCase())
        .maybeSingle();

      if (error || !data) return null;
      if (data.password_hash && data.password_hash !== passwordHash) {
        throw new Error('E-mail ou senha incorretos.');
      }

      return {
        id: String(data.id),
        email: String(data.email),
        name: String(data.name),
        currentStreakDays: Number(data.current_streak_days || 0),
        highestStreakDays: Number(data.highest_streak_days || 0),
        missesThisWeek: Number(data.misses_this_week || 0),
        currentWeekNumber: Number(data.current_week_number || 1),
        currentYear: Number(data.current_year || 2026),
        lastWorkoutDate: data.last_workout_date ? String(data.last_workout_date) : undefined,
        createdAt: String(data.created_at || new Date().toISOString())
      };
    } catch (err) {
      if (err instanceof Error && err.message === 'E-mail ou senha incorretos.') {
        throw err;
      }
      return null;
    }
  }

  static async pullAllUserData(userId: string): Promise<{
    routines?: Routine[];
    sessions?: WorkoutSession[];
    bodyweightLogs?: { date: string; weightKg: number }[];
  } | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const [routinesRes, sessionsRes, bwRes] = await Promise.all([
        supabase.from('routines').select('*').eq('user_id', userId),
        supabase.from('workout_sessions').select('*').eq('user_id', userId).order('date', { ascending: false }),
        supabase.from('bodyweight_logs').select('*').eq('user_id', userId).order('date', { ascending: true })
      ]);

      const routines: Routine[] | undefined = routinesRes.data?.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        name: String(r.name),
        description: r.description ? String(r.description) : undefined,
        days: Array.isArray(r.days) ? r.days : [],
        isActive: Boolean(r.is_active),
        createdAt: String(r.created_at || new Date().toISOString())
      }));

      const sessions: WorkoutSession[] | undefined = sessionsRes.data?.map((s: Record<string, unknown>) => ({
        id: String(s.id),
        userId: String(s.user_id),
        routineId: s.routine_id ? String(s.routine_id) : undefined,
        routineDayId: s.routine_day_id ? String(s.routine_day_id) : undefined,
        routineName: s.routine_name ? String(s.routine_name) : undefined,
        dayName: String(s.day_name),
        date: String(s.date),
        startTime: String(s.start_time),
        endTime: String(s.end_time),
        durationSeconds: Number(s.duration_seconds || 0),
        exercises: Array.isArray(s.exercises) ? s.exercises : [],
        cardios: Array.isArray(s.cardios) ? s.cardios : [],
        totalVolumeKg: Number(s.total_volume_kg || 0),
        userBodyweightKg: s.user_bodyweight_kg ? Number(s.user_bodyweight_kg) : undefined,
        notes: s.notes ? String(s.notes) : undefined
      }));

      const bodyweightLogs = bwRes.data?.map((b: Record<string, unknown>) => ({
        date: String(b.date),
        weightKg: Number(b.weight_kg)
      }));

      return { routines, sessions, bodyweightLogs };
    } catch {
      return null;
    }
  }
}

