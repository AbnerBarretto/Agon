import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { CreateRoutineDto } from './dto/create-routine.dto';

export interface RoutineEntity {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  days: any[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class RoutinesService {
  private readonly logger = new Logger(RoutinesService.name);
  private inMemoryRoutines: Map<string, RoutineEntity> = new Map();

  constructor(private readonly databaseService: DatabaseService) {}

  async getUserRoutines(userId: string): Promise<RoutineEntity[]> {
    const supabase = this.databaseService.getClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('routines')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data as RoutineEntity[];
      }
    }

    // Fallback in-memory
    const list: RoutineEntity[] = [];
    for (const r of this.inMemoryRoutines.values()) {
      if (r.user_id === userId) {
        list.push(r);
      }
    }
    return list;
  }

  async saveRoutine(userId: string, dto: CreateRoutineDto): Promise<RoutineEntity> {
    const routineId = dto.id || 'routine_' + Date.now();
    const now = new Date().toISOString();

    const entity: RoutineEntity = {
      id: routineId,
      user_id: userId,
      name: dto.name.trim(),
      description: dto.description?.trim() || '',
      days: dto.days || [],
      is_active: Boolean(dto.isActive),
      created_at: now,
      updated_at: now
    };

    this.inMemoryRoutines.set(routineId, entity);

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('routines').upsert({
          id: entity.id,
          user_id: entity.user_id,
          name: entity.name,
          description: entity.description,
          days: entity.days,
          is_active: entity.is_active,
          updated_at: entity.updated_at
        });
      } catch (err) {
        this.logger.warn(`Erro ao persistir rotina no Supabase: ${err}`);
      }
    }

    return entity;
  }

  async setActiveRoutine(userId: string, routineId: string): Promise<void> {
    const userRoutines = await this.getUserRoutines(userId);
    const target = userRoutines.find(r => r.id === routineId);
    if (!target) {
      throw new NotFoundException('Rotina não encontrada.');
    }

    // Desativa as outras e ativa a selecionada
    for (const r of userRoutines) {
      r.is_active = r.id === routineId;
      this.inMemoryRoutines.set(r.id, r);
    }

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        // Desativa todas do usuário
        await supabase.from('routines').update({ is_active: false }).eq('user_id', userId);
        // Ativa a desejada
        await supabase.from('routines').update({ is_active: true }).eq('id', routineId).eq('user_id', userId);
      } catch (err) {
        this.logger.warn(`Erro ao alternar rotina ativa no Supabase: ${err}`);
      }
    }
  }

  async deleteRoutine(userId: string, routineId: string): Promise<void> {
    const routine = this.inMemoryRoutines.get(routineId);
    if (routine && routine.user_id !== userId) {
      throw new ForbiddenException('Você não tem permissão para excluir esta rotina.');
    }

    this.inMemoryRoutines.delete(routineId);

    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        await supabase.from('routines').delete().eq('id', routineId).eq('user_id', userId);
      } catch (err) {
        this.logger.warn(`Erro ao excluir rotina no Supabase: ${err}`);
      }
    }
  }
}
