import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards
} from '@nestjs/common';
import { RoutinesService } from './routines.service';
import { CreateRoutineDto } from './dto/create-routine.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('routines')
@UseGuards(JwtAuthGuard)
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Get()
  async getRoutines(@CurrentUser('userId') userId: string) {
    return this.routinesService.getUserRoutines(userId);
  }

  @Post()
  async saveRoutine(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateRoutineDto
  ) {
    return this.routinesService.saveRoutine(userId, dto);
  }

  @Patch(':id/activate')
  async activateRoutine(
    @CurrentUser('userId') userId: string,
    @Param('id') routineId: string
  ) {
    await this.routinesService.setActiveRoutine(userId, routineId);
    return { success: true, message: 'Rotina ativada com sucesso.' };
  }

  @Delete(':id')
  async deleteRoutine(
    @CurrentUser('userId') userId: string,
    @Param('id') routineId: string
  ) {
    await this.routinesService.deleteRoutine(userId, routineId);
    return { success: true, message: 'Rotina excluída com sucesso.' };
  }
}
