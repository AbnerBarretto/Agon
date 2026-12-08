import type { UserProfile, Routine, WorkoutSession, RoutineDay } from './index';
import { maskEmail } from '../utils/maskUtils';

/**
 * ============================================================================
 * DESIGN PATTERN: DATA TRANSFER OBJECTS (DTOs) & MAPPERS
 * ============================================================================
 * Camada de abstração e segurança para trânsito e apresentação de dados.
 * Impede que campos internos confidenciais (ex: senhas, hashes, metadados
 * internos do banco) vazem para a interface ou clientes externos.
 */

/**
 * DTO para exibição pública e segura do perfil do atleta
 */
export interface UserDTO {
  id: string;
  name: string;
  maskedEmail: string;
  currentStreakDays: number;
  highestStreakDays: number;
  missesThisWeek: number;
  createdAt: string;
  lastWorkoutDate?: string;
}

/**
 * DTO para trânsito e visualização de rotinas
 */
export interface RoutineDTO {
  id: string;
  name: string;
  description?: string;
  totalDays: number;
  days: RoutineDay[];
  isActive: boolean;
  createdAt: string;
}

/**
 * DTO consolidado para exibição resumida e segura de histórico de treino
 */
export interface WorkoutSessionDTO {
  id: string;
  dayName: string;
  routineName?: string;
  date: string;
  durationMinutes: number;
  totalVolumeKg: number;
  totalExercises: number;
  totalCardios: number;
  userBodyweightKg?: number;
  startTime: string;
  endTime: string;
}

/**
 * Mapper estático e imutável para conversão de entidades em DTOs seguros
 */
export class UserMapper {
  static toDTO(user: UserProfile | null | undefined, style: 'ellipsis' | 'asterisk' | 'compact' = 'ellipsis'): UserDTO | null {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      maskedEmail: maskEmail(user.email, { style }),
      currentStreakDays: user.currentStreakDays ?? 0,
      highestStreakDays: user.highestStreakDays ?? 0,
      missesThisWeek: user.missesThisWeek ?? 0,
      createdAt: user.createdAt,
      lastWorkoutDate: user.lastWorkoutDate
    };
  }
}

export class RoutineMapper {
  static toDTO(routine: Routine): RoutineDTO {
    return {
      id: routine.id,
      name: routine.name,
      description: routine.description || '',
      totalDays: routine.days?.length || 0,
      days: routine.days || [],
      isActive: Boolean(routine.isActive),
      createdAt: routine.createdAt
    };
  }

  static toDTOList(routines: Routine[]): RoutineDTO[] {
    return routines.map(RoutineMapper.toDTO);
  }
}

export class WorkoutSessionMapper {
  static toDTO(session: WorkoutSession): WorkoutSessionDTO {
    return {
      id: session.id,
      dayName: session.dayName,
      routineName: session.routineName,
      date: session.date,
      durationMinutes: Math.round((session.durationSeconds || 0) / 60),
      totalVolumeKg: session.totalVolumeKg || 0,
      totalExercises: session.exercises?.length || 0,
      totalCardios: session.cardios?.length || 0,
      userBodyweightKg: session.userBodyweightKg,
      startTime: session.startTime,
      endTime: session.endTime
    };
  }

  static toDTOList(sessions: WorkoutSession[]): WorkoutSessionDTO[] {
    return sessions.map(WorkoutSessionMapper.toDTO);
  }
}
