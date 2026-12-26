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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger';
import { RoutinesService } from './routines.service';
import { CreateRoutineDto } from './dto/create-routine.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Routines')
@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse({ description: 'Token JWT ausente ou inválido.' })
@Controller('routines')
@UseGuards(JwtAuthGuard)
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista todas as rotinas de treino do atleta autenticado' })
  @ApiOkResponse({ description: 'Lista de rotinas retornada com sucesso.' })
  async getRoutines(@CurrentUser('userId') userId: string) {
    return this.routinesService.getUserRoutines(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Cria ou atualiza uma rotina de treino' })
  @ApiCreatedResponse({ description: 'Rotina salva com sucesso.' })
  async saveRoutine(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateRoutineDto
  ) {
    return this.routinesService.saveRoutine(userId, dto);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Define uma rotina como ativa para o atleta' })
  @ApiParam({ name: 'id', description: 'Identificador único da rotina' })
  @ApiOkResponse({ description: 'Rotina ativada com sucesso.' })
  async activateRoutine(
    @CurrentUser('userId') userId: string,
    @Param('id') routineId: string
  ) {
    await this.routinesService.setActiveRoutine(userId, routineId);
    return { success: true, message: 'Rotina ativada com sucesso.' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Exclui uma rotina do atleta' })
  @ApiParam({ name: 'id', description: 'Identificador único da rotina' })
  @ApiOkResponse({ description: 'Rotina excluída com sucesso.' })
  async deleteRoutine(
    @CurrentUser('userId') userId: string,
    @Param('id') routineId: string
  ) {
    await this.routinesService.deleteRoutine(userId, routineId);
    return { success: true, message: 'Rotina excluída com sucesso.' };
  }
}
