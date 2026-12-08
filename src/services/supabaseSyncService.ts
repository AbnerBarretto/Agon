import { supabase, isSupabaseConfigured } from './supabaseClient';
import { AgonStorageService, getISOWeekNumber, type StorageChangeEvent } from './storage';
import type { 
  UserProfile, 
  Routine, 
  WorkoutSession, 
  RoutineDay, 
  ExerciseDefinition, 
  CardioDefinition 
} from '../types';

export type SyncStatus = 'idle' | 'saving' | 'synced' | 'error' | 'offline';

type SyncStatusListener = (status: SyncStatus) => void;

export class SupabaseSyncService {
  private static status: SyncStatus = 'idle';
  private static statusListeners: Set<SyncStatusListener> = new Set();
  private static routineDebounceTimers: Map<string, number> = new Map();
  private static isAutoSyncInitialized = false;

  /**
   * Obtém o status atual da sincronização
   */
  static getSyncStatus(): SyncStatus {
    return this.status;
  }

  /**
   * Inscreve um componente para receber atualizações de status de sincronização
   */
  static onSyncStatusChange(callback: SyncStatusListener): () => void {
    this.statusListeners.add(callback);
    callback(this.status);
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  private static setStatus(newStatus: SyncStatus) {
    this.status = newStatus;
    this.statusListeners.forEach(listener => {
      try {
        listener(newStatus);
      } catch (err) {
        console.error('Erro no listener de status de sincronização:', err);
      }
    });
  }

  /**
   * Inicializa o observador reativo de autosave.
   * Conecta as alterações locais do AgonStorageService diretamente ao Supabase.
   */
  static initAutoSync() {
    if (this.isAutoSyncInitialized) return;
    this.isAutoSyncInitialized = true;

    // Monitora conectividade de rede
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        const user = AgonStorageService.getCurrentUser();
        if (user && isSupabaseConfigured) {
          this.pullFromCloud(user.id);
        }
      });
      window.addEventListener('offline', () => {
        this.setStatus('offline');
      });
    }

    // Subscreve aos eventos reativos emitidos pelo AgonStorageService
    AgonStorageService.subscribe((event: StorageChangeEvent) => {
      if (!isSupabaseConfigured || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return;
      }

      const user = AgonStorageService.getCurrentUser();
      // Não sincroniza se for apenas usuário default local de demonstração
      if (!user || user.id === 'local-athlete') {
        return;
      }

      switch (event.type) {
        case 'ROUTINE_SAVED':
          this.debouncePushRoutine(event.routine);
          break;
        case 'ROUTINE_DELETED':
          this.deleteRoutine(event.routineId);
          break;
        case 'WORKOUT_SAVED':
          this.pushWorkoutSession(event.session);
          break;
        case 'BODYWEIGHT_LOGGED':
          this.pushBodyweight(event.weightKg, event.date);
          break;
        case 'CUSTOM_EXERCISE_ADDED':
          this.pushCustomExercise(event.exercise);
          break;
        case 'CUSTOM_CARDIO_ADDED':
          this.pushCustomCardio(event.cardio);
          break;
      }
    });

    // Se já houver um usuário autenticado ativo no boot, puxar seus dados
    const currentUser = AgonStorageService.getCurrentUser();
    if (currentUser && currentUser.id !== 'local-athlete' && isSupabaseConfigured) {
      this.pullFromCloud(currentUser.id).catch(() => {});
    }
  }

  /**
   * Debounce inteligente para salvar rotinas sem sobrecarregar a rede durante a edição
   */
  private static debouncePushRoutine(routine: Routine) {
    if (this.routineDebounceTimers.has(routine.id)) {
      clearTimeout(this.routineDebounceTimers.get(routine.id));
    }

    this.setStatus('saving');

    const timer = window.setTimeout(async () => {
      this.routineDebounceTimers.delete(routine.id);
      await this.pushRoutine(routine);
    }, 800);

    this.routineDebounceTimers.set(routine.id, timer);
  }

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

        // Salva perfil localmente sem expor a senha em texto claro
        await AgonStorageService.registerUser(name.trim(), cleanEmail, password, true);

        // Inicia sincronização reativa
        this.initAutoSync();

        return newUser;
      } catch (err: any) {
        console.warn('Supabase Auth error, tentando fallback local:', err);
        throw err;
      }
    }

    // Fallback local se não configurado
    const localUser = await AgonStorageService.registerUser(name.trim(), cleanEmail, password, true);
    this.initAutoSync();
    return localUser;
  }

  /**
   * Realiza login no Supabase Auth e inicia sincronização automática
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

        // Ativa listeners de salvamento automático
        this.initAutoSync();

        // Dispara sincronização em segundo plano da nuvem
        this.pullFromCloud(userId).catch(e => console.warn('Erro ao puxar dados da nuvem:', e));

        return profile;
      } catch (err: any) {
        // Se falhar a conexão remota, tenta autenticar localmente se existir registro local
        try {
          const localUser = await AgonStorageService.loginUser(cleanEmail, password);
          this.initAutoSync();
          return localUser;
        } catch {
          throw err;
        }
      }
    }

    // Fallback local
    const user = await AgonStorageService.loginUser(cleanEmail, password);
    this.initAutoSync();
    return user;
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
    this.setStatus('idle');
    AgonStorageService.logoutUser();
  }

  /**
   * Puxa todos os dados do usuário da nuvem para o armazenamento local
   */
  static async pullFromCloud(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    this.setStatus('saving');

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

      this.setStatus('synced');
    } catch (err) {
      console.warn('Falha na sincronização cloud -> local:', err);
      this.setStatus('error');
    }
  }

  /**
   * Salva ou atualiza uma rotina na nuvem
   */
  static async pushRoutine(routine: Routine): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user || user.id === 'local-athlete') return;

    this.setStatus('saving');

    try {
      const { error } = await supabase.from('routines').upsert({
        id: routine.id,
        user_id: user.id,
        name: routine.name,
        description: routine.description,
        days: routine.days,
        is_active: routine.isActive,
        updated_at: new Date().toISOString()
      });

      if (error) throw error;
      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao sincronizar rotina com Supabase:', e);
      this.setStatus('error');
    }
  }

  /**
   * Remove uma rotina da nuvem
   */
  static async deleteRoutine(routineId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    try {
      this.setStatus('saving');
      const { error } = await supabase.from('routines').delete().eq('id', routineId);
      if (error) throw error;
      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao remover rotina do Supabase:', e);
      this.setStatus('error');
    }
  }

  /**
   * Salva uma sessão de treino finalizada na nuvem
   */
  static async pushWorkoutSession(session: WorkoutSession): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user || user.id === 'local-athlete') return;

    this.setStatus('saving');

    try {
      const { error } = await supabase.from('workout_sessions').upsert({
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

      if (error) throw error;

      // Também atualiza o streak do perfil na nuvem
      await supabase.from('profiles').update({
        current_streak_days: user.currentStreakDays,
        highest_streak_days: user.highestStreakDays,
        last_workout_date: session.date,
        updated_at: new Date().toISOString()
      }).eq('id', user.id);

      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao sincronizar sessão de treino com Supabase:', e);
      this.setStatus('error');
    }
  }

  /**
   * Salva pesagem corporal na nuvem
   */
  static async pushBodyweight(weightKg: number, dateKey: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user || user.id === 'local-athlete') return;

    this.setStatus('saving');

    try {
      const { error } = await supabase.from('bodyweight_logs').upsert({
        user_id: user.id,
        date: dateKey,
        weight_kg: weightKg
      }, { onConflict: 'user_id,date' });

      if (error) throw error;
      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao sincronizar peso corporal com Supabase:', e);
      this.setStatus('error');
    }
  }

  /**
   * Salva exercício customizado na nuvem
   */
  static async pushCustomExercise(exercise: ExerciseDefinition): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user || user.id === 'local-athlete') return;

    try {
      this.setStatus('saving');
      const { error } = await supabase.from('custom_exercises').upsert({
        id: exercise.id,
        user_id: user.id,
        name: exercise.name,
        primary_muscles: exercise.primaryMuscles,
        secondary_muscles: exercise.secondaryMuscles || [],
        category: exercise.category,
        equipment: exercise.equipment,
        default_sets: exercise.defaultSets,
        default_reps: exercise.defaultReps
      });

      if (error) throw error;
      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao sincronizar exercício customizado com Supabase:', e);
      this.setStatus('error');
    }
  }

  /**
   * Salva cardio customizado na nuvem
   */
  static async pushCustomCardio(cardio: CardioDefinition): Promise<void> {
    if (!isSupabaseConfigured) return;
    const user = AgonStorageService.getCurrentUser();
    if (!user || user.id === 'local-athlete') return;

    try {
      this.setStatus('saving');
      const { error } = await supabase.from('custom_cardios').upsert({
        id: cardio.id,
        user_id: user.id,
        name: cardio.name,
        type: cardio.type,
        default_duration_minutes: cardio.defaultDurationMinutes,
        default_distance_km: cardio.defaultDistanceKm,
        default_intensity: cardio.defaultIntensity
      });

      if (error) throw error;
      this.setStatus('synced');
    } catch (e) {
      console.warn('Erro ao sincronizar cardio customizado com Supabase:', e);
      this.setStatus('error');
    }
  }
}

// Inicia automaticamente o autosave reativo ao carregar o módulo
SupabaseSyncService.initAutoSync();
