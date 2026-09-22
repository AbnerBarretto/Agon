import { supabase, isSupabaseConfigured } from './supabaseClient';
import { AgonStorageService, getISOWeekNumber } from './storage';
import type { UserProfile, Routine, WorkoutSession, RoutineDay } from '../types';

export class SupabaseSyncService {
  /**
   * Realiza cadastro no Supabase Auth
   * Salva metadados como nome do guerreiro
   */
  static async registerUser(name: string, email: string, password: string): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              name: name.trim()
            }
          }
        });

        if (error) {
          throw new Error(error.message);
        }

        const userId = data.user?.id || 'usr_' + Date.now();
        const { week, year } = getISOWeekNumber(new Date());

        const newUser: UserProfile = {
          id: userId,
          email: cleanEmail,
          name: name.trim(),
          currentStreakDays: 0,
          highestStreakDays: 0,
          missesThisWeek: 0,
          currentWeekNumber: week,
          currentYear: year,
          createdAt: new Date().toISOString()
        };

        // Salva cópia localmente no storage também
        AgonStorageService.registerUser(name.trim(), cleanEmail, password, false);

        return newUser;
      } catch (err: any) {
        console.warn('Supabase Auth error, tentando fallback local:', err);
        throw err;
      }
    }

    // Fallback local se não configurado
    return AgonStorageService.registerUser(name.trim(), cleanEmail, password, false);
  }

  /**
   * Realiza login no Supabase Auth e inicia sincronização
   */
  static async loginUser(email: string, password: string): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) {
          throw new Error(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message);
        }

        const authUser = data.user;
        const userId = authUser.id;
        const name = authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Atleta';
        const { week, year } = getISOWeekNumber(new Date());

        // Tentar obter perfil remoto
        let profile = AgonStorageService.getCurrentUser();
        try {
          const { data: remoteProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle();

          if (remoteProfile) {
            profile = {
              id: remoteProfile.id,
              email: remoteProfile.email,
              name: remoteProfile.name,
              currentStreakDays: remoteProfile.current_streak_days || 0,
              highestStreakDays: remoteProfile.highest_streak_days || 0,
              missesThisWeek: remoteProfile.misses_this_week || 0,
              currentWeekNumber: remoteProfile.current_week_number || week,
              currentYear: remoteProfile.current_year || year,
              lastWorkoutDate: remoteProfile.last_workout_date,
              createdAt: remoteProfile.created_at
            };
          }
        } catch {
          // Tabela profiles pode ainda não ter sido criada pelo usuário no SQL Editor
        }

        if (!profile || profile.id !== userId) {
          profile = {
            id: userId,
            email: cleanEmail,
            name,
            currentStreakDays: 0,
            highestStreakDays: 0,
            missesThisWeek: 0,
            currentWeekNumber: week,
            currentYear: year,
            createdAt: new Date().toISOString()
          };
        }

        AgonStorageService.setCurrentUser(profile);

        // Dispara sincronização em segundo plano
        this.pullFromCloud(userId).catch(e => console.warn('Erro ao puxar dados da nuvem:', e));

        return profile;
      } catch (err: any) {
        // Se falhar a conexão remota, tenta autenticar localmente se existir registro local
        try {
          const localUser = AgonStorageService.loginUser(cleanEmail, password);
          return localUser;
        } catch {
          throw err;
        }
      }
    }

    // Fallback local
    return AgonStorageService.loginUser(cleanEmail, password);
  }

  /**
   * Realiza logout no Supabase e limpa sessão ativa
   */
  static async logoutUser(): Promise<void> {
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.warn('Erro ao sair do Supabase:', e);
    }
    AgonStorageService.logoutUser();
  }

  /**
   * Puxa todos os dados do usuário da nuvem para o armazenamento local
   */
  static async pullFromCloud(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    try {
      // 1. Puxar Rotinas
      const { data: remoteRoutines } = await supabase
        .from('routines')
        .select('*')
        .eq('user_id', userId);

      if (remoteRoutines && remoteRoutines.length > 0) {
        const mappedRoutines: Routine[] = remoteRoutines.map(r => ({
          id: r.id,
          name: r.name,
          description: r.description || '',
          days: (r.days as RoutineDay[]) || [],
          isActive: r.is_active,
          createdAt: r.created_at
        }));
        
        // Mescla com rotinas locais existentes
        const localRoutines = AgonStorageService.getRoutines();
        const mergedMap = new Map<string, Routine>();
        localRoutines.forEach(r => mergedMap.set(r.id, r));
        mappedRoutines.forEach(r => mergedMap.set(r.id, r));
        
        const mergedList = Array.from(mergedMap.values());
        localStorage.setItem('agon_routines', JSON.stringify(mergedList));
      }

      // 2. Puxar Sessões de Treino
      const { data: remoteSessions } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (remoteSessions && remoteSessions.length > 0) {
        const localSessions = AgonStorageService.getWorkoutSessions();
        const sessionMap = new Map<string, WorkoutSession>();
        localSessions.forEach(s => sessionMap.set(s.id, s));
        
        remoteSessions.forEach(s => {
          sessionMap.set(s.id, {
            id: s.id,
            userId: s.user_id,
            routineId: s.routine_id,
            routineDayId: s.routine_day_id,
            routineName: s.routine_name,
            dayName: s.day_name,
            date: s.date,
            startTime: s.start_time,
            endTime: s.end_time,
            durationSeconds: s.duration_seconds,
            exercises: s.exercises,
            cardios: s.cardios,
            totalVolumeKg: Number(s.total_volume_kg || 0),
            userBodyweightKg: s.user_bodyweight_kg ? Number(s.user_bodyweight_kg) : undefined
          });
        });

        const sorted = Array.from(sessionMap.values()).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        localStorage.setItem('agon_workout_sessions', JSON.stringify(sorted));
      }

      // 3. Puxar Pesagens Corporais
      const { data: remoteLogs } = await supabase
        .from('bodyweight_logs')
        .select('date, weight_kg')
        .eq('user_id', userId);

      if (remoteLogs && remoteLogs.length > 0) {
        remoteLogs.forEach(l => {
          AgonStorageService.logBodyweight(Number(l.weight_kg), l.date);
        });
      }
    } catch (err) {
      console.warn('Falha na sincronização cloud -> local (as tabelas podem ainda não ter sido criadas):', err);
    }
  }

  /**
   * Salva ou atualiza uma rotina na nuvem
   */
  static async pushRoutine(routine: Routine): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user) return;

    try {
      await supabase.from('routines').upsert({
        id: routine.id,
        user_id: user.id,
        name: routine.name,
        description: routine.description,
        days: routine.days,
        is_active: routine.isActive,
        updated_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn('Erro ao sincronizar rotina com Supabase:', e);
    }
  }

  /**
   * Remove uma rotina da nuvem
   */
  static async deleteRoutine(routineId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.from('routines').delete().eq('id', routineId);
    } catch (e) {
      console.warn('Erro ao remover rotina do Supabase:', e);
    }
  }

  /**
   * Salva uma sessão de treino finalizada na nuvem
   */
  static async pushWorkoutSession(session: WorkoutSession): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user) return;

    try {
      await supabase.from('workout_sessions').upsert({
        id: session.id,
        user_id: user.id,
        routine_id: session.routineId,
        routine_day_id: session.routineDayId,
        routine_name: session.routineName,
        day_name: session.dayName,
        date: session.date,
        start_time: session.startTime,
        end_time: session.endTime,
        duration_seconds: session.durationSeconds,
        exercises: session.exercises,
        cardios: session.cardios,
        total_volume_kg: session.totalVolumeKg,
        user_bodyweight_kg: session.userBodyweightKg
      });
    } catch (e) {
      console.warn('Erro ao sincronizar sessão de treino com Supabase:', e);
    }
  }

  /**
   * Salva pesagem corporal na nuvem
   */
  static async pushBodyweight(weightKg: number, dateKey: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user) return;

    try {
      await supabase.from('bodyweight_logs').upsert({
        user_id: user.id,
        date: dateKey,
        weight_kg: weightKg
      }, { onConflict: 'user_id,date' });
    } catch (e) {
      console.warn('Erro ao sincronizar peso corporal com Supabase:', e);
    }
  }
}
