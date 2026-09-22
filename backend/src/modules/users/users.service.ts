import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { UserResponseDto } from './dto/user-response.dto';
import { maskEmail } from '../../common/utils/mask-utils';

export interface UserEntity {
  id: string;
  email: string;
  name: string;
  password_hash?: string;
  current_streak_days: number;
  highest_streak_days: number;
  misses_this_week: number;
  current_week_number?: number;
  current_year?: number;
  last_workout_date?: string;
  created_at: string;
  updated_at?: string;
}

@Injectable()
export class UsersService {
  // Cache / repositório em memória para consistência imediata
  private inMemoryUsers: Map<string, UserEntity> = new Map();

  constructor(private readonly databaseService: DatabaseService) {}

  async findById(id: string): Promise<UserEntity | null> {
    const supabase = this.databaseService.getClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (data) {
        return data as UserEntity;
      }
    }
    return this.inMemoryUsers.get(id) || null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const cleanEmail = email.trim().toLowerCase();
    const supabase = this.databaseService.getClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (data) {
        return data as UserEntity;
      }
    }

    for (const user of this.inMemoryUsers.values()) {
      if (user.email.toLowerCase() === cleanEmail) {
        return user;
      }
    }
    return null;
  }

  async createProfile(user: UserEntity): Promise<UserEntity> {
    this.inMemoryUsers.set(user.id, user);

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          current_streak_days: user.current_streak_days || 0,
          highest_streak_days: user.highest_streak_days || 0,
          misses_this_week: user.misses_this_week || 0,
          current_week_number: user.current_week_number,
          current_year: user.current_year,
          created_at: user.created_at || new Date().toISOString()
        });
      } catch (err) {
        console.warn('Erro ao persistir perfil no Supabase:', err);
      }
    }

    return user;
  }

  async updateStreak(
    userId: string,
    streakDays: number,
    highestDays: number,
    lastWorkoutDate: string
  ): Promise<void> {
    const existing = await this.findById(userId);
    if (existing) {
      existing.current_streak_days = streakDays;
      existing.highest_streak_days = Math.max(existing.highest_streak_days, highestDays);
      existing.last_workout_date = lastWorkoutDate;
      this.inMemoryUsers.set(userId, existing);
    }

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('profiles').update({
          current_streak_days: streakDays,
          highest_streak_days: highestDays,
          last_workout_date: lastWorkoutDate,
          updated_at: new Date().toISOString()
        }).eq('id', userId);
      } catch (err) {
        console.warn('Erro ao atualizar streak no Supabase:', err);
      }
    }
  }

  toResponseDto(entity: UserEntity): UserResponseDto {
    return {
      id: entity.id,
      name: entity.name,
      maskedEmail: maskEmail(entity.email),
      currentStreakDays: entity.current_streak_days || 0,
      highestStreakDays: entity.highest_streak_days || 0,
      missesThisWeek: entity.misses_this_week || 0,
      currentWeekNumber: entity.current_week_number,
      currentYear: entity.current_year,
      lastWorkoutDate: entity.last_workout_date,
      createdAt: entity.created_at
    };
  }
}
