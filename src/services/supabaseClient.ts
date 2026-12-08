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

  static async pushUserProfile(user: UserProfile, passwordHash?: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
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
      await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    } catch {
      // Silencioso em modo offline
    }
  }

  static async pushRoutine(userId: string, routine: Routine): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.from('routines').upsert({
        id: routine.id,
        user_id: userId,
        name: routine.name,
        description: routine.description || null,
        days: routine.days,
        is_active: !!routine.isActive,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
    } catch {
      // Silencioso em modo offline
    }
  }

  static async deleteRoutineRemote(routineId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.from('routines').delete().eq('id', routineId);
    } catch {
      // Silencioso em modo offline
    }
  }

  static async pushWorkoutSession(session: WorkoutSession): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.from('workout_sessions').upsert({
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
    } catch {
      // Silencioso em modo offline
    }
  }

  static async pushBodyweight(userId: string, date: string, weightKg: number): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.from('bodyweight_logs').upsert({
        id: `${userId}_${date}`,
        user_id: userId,
        date,
        weight_kg: weightKg
      }, { onConflict: 'id' });
    } catch {
      // Silencioso em modo offline
    }
  }

  static async pushCustomExercise(userId: string, ex: ExerciseDefinition): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      await supabase.from('custom_exercises').upsert({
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
    } catch {
      // Silencioso em modo offline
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

