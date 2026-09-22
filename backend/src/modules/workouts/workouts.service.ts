import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { UsersService } from '../users/users.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { LogBodyweightDto } from './dto/log-bodyweight.dto';

export interface WorkoutSessionEntity {
  id: string;
  user_id: string;
  routine_id?: string;
  routine_day_id?: string;
  routine_name?: string;
  day_name: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_seconds: number;
  exercises: any[];
  cardios: any[];
  total_volume_kg: number;
  user_bodyweight_kg?: number;
  created_at: string;
}

@Injectable()
export class WorkoutsService {
  private readonly logger = new Logger(WorkoutsService.name);
  private inMemorySessions: WorkoutSessionEntity[] = [];
  private inMemoryWeightLogs: { user_id: string; date: string; weight_kg: number }[] = [];

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly usersService: UsersService
  ) {}

  /**
   * Calcula o volume load (tonelagem) total: somatório de (séries x repetições x carga em kg)
   */
  calculateVolumeLoad(exercises: any[]): number {
    let total = 0;
    if (!Array.isArray(exercises)) return 0;

    for (const ex of exercises) {
      if (ex.sets && Array.isArray(ex.sets)) {
        for (const s of ex.sets) {
          if (s.completed && Number(s.weightKg) > 0 && Number(s.reps) > 0) {
            total += Number(s.weightKg) * Number(s.reps);
          }
        }
      }
    }
    return Math.round(total * 100) / 100;
  }

  async saveWorkout(userId: string, dto: CreateWorkoutDto): Promise<WorkoutSessionEntity> {
    const sessionId = dto.id || 'sess_' + Date.now();
    const calculatedVolume = dto.totalVolumeKg !== undefined && dto.totalVolumeKg > 0 
      ? dto.totalVolumeKg 
      : this.calculateVolumeLoad(dto.exercises);

    const entity: WorkoutSessionEntity = {
      id: sessionId,
      user_id: userId,
      routine_id: dto.routineId,
      routine_day_id: dto.routineDayId,
      routine_name: dto.routineName,
      day_name: dto.dayName,
      date: dto.date,
      start_time: dto.startTime,
      end_time: dto.endTime,
      duration_seconds: dto.durationSeconds,
      exercises: dto.exercises || [],
      cardios: dto.cardios || [],
      total_volume_kg: calculatedVolume,
      user_bodyweight_kg: dto.userBodyweightKg,
      created_at: new Date().toISOString()
    };

    this.inMemorySessions.unshift(entity);

    // 1. Persistência da sessão
    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('workout_sessions').upsert({
          id: entity.id,
          user_id: entity.user_id,
          routine_id: entity.routine_id,
          routine_day_id: entity.routine_day_id,
          routine_name: entity.routine_name,
          day_name: entity.day_name,
          date: entity.date,
          start_time: entity.start_time,
          end_time: entity.end_time,
          duration_seconds: entity.duration_seconds,
          exercises: entity.exercises,
          cardios: entity.cardios,
          total_volume_kg: entity.total_volume_kg,
          user_bodyweight_kg: entity.user_bodyweight_kg
        });
      } catch (err) {
        this.logger.warn(`Erro ao salvar sessão no Supabase: ${err}`);
      }
    }

    // 2. Se registrou peso corporal, salvar no histórico de pesagem
    if (dto.userBodyweightKg && dto.userBodyweightKg > 0) {
      await this.logBodyweight(userId, {
        weightKg: dto.userBodyweightKg,
        date: dto.date
      });
    }

    // 3. Atualizar gamificação de Streaks do Atleta
    await this.updateUserStreak(userId, dto.date);

    return entity;
  }

  async getHistory(userId: string, limit: number = 30): Promise<WorkoutSessionEntity[]> {
    const supabase = this.databaseService.getClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(limit);

      if (!error && data) {
        return data as WorkoutSessionEntity[];
      }
    }

    return this.inMemorySessions
      .filter(s => s.user_id === userId)
      .slice(0, limit);
  }

  async logBodyweight(userId: string, dto: LogBodyweightDto) {
    const dateKey = dto.date || new Date().toISOString().split('T')[0];

    const existingIdx = this.inMemoryWeightLogs.findIndex(
      l => l.user_id === userId && l.date === dateKey
    );
    if (existingIdx >= 0) {
      this.inMemoryWeightLogs[existingIdx].weight_kg = dto.weightKg;
    } else {
      this.inMemoryWeightLogs.push({
        user_id: userId,
        date: dateKey,
        weight_kg: dto.weightKg
      });
    }

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('bodyweight_logs').upsert(
          {
            user_id: userId,
            date: dateKey,
            weight_kg: dto.weightKg
          },
          { onConflict: 'user_id,date' }
        );
      } catch (err) {
        this.logger.warn(`Erro ao persistir peso no Supabase: ${err}`);
      }
    }

    return { success: true, date: dateKey, weightKg: dto.weightKg };
  }

  private async updateUserStreak(userId: string, workoutDateKey: string) {
    const user = await this.usersService.findById(userId);
    if (!user) return;

    let currentStreak = user.current_streak_days || 0;
    let highestStreak = user.highest_streak_days || 0;

    if (!user.last_workout_date) {
      currentStreak = 1;
    } else if (user.last_workout_date !== workoutDateKey) {
      const prevDate = new Date(user.last_workout_date);
      const currDate = new Date(workoutDateKey);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24));

      if (diffDays === 1) {
        currentStreak += 1;
      } else if (diffDays <= 3) {
        // Tolerância de descanso de fim de semana
        currentStreak += 1;
      } else {
        currentStreak = 1;
      }
    }

    highestStreak = Math.max(highestStreak, currentStreak);
    await this.usersService.updateStreak(userId, currentStreak, highestStreak, workoutDateKey);
  }
}
