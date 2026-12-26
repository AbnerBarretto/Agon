import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse
} from '@nestjs/swagger';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { LogBodyweightDto } from './dto/log-bodyweight.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Workouts')
@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse({ description: 'Token JWT ausente ou inválido.' })
@Controller('workouts')
@UseGuards(JwtAuthGuard)
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post('session')
  @ApiOperation({ summary: 'Registra uma sessão de treino concluída' })
  @ApiCreatedResponse({ description: 'Sessão de treino registrada com sucesso.' })
  async saveWorkout(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWorkoutDto
  ) {
    return this.workoutsService.saveWorkout(userId, dto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Lista o histórico de treinos do atleta' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Quantidade máxima de sessões retornadas (padrão: 30)'
  })
  @ApiOkResponse({ description: 'Histórico de sessões retornado com sucesso.' })
  async getHistory(
    @CurrentUser('userId') userId: string,
    @Query('limit') limit?: string
  ) {
    const numLimit = limit ? parseInt(limit, 10) : 30;
    return this.workoutsService.getHistory(userId, numLimit);
  }

  @Post('bodyweight')
  @ApiOperation({ summary: 'Registra uma medição de peso corporal' })
  @ApiCreatedResponse({ description: 'Peso corporal registrado com sucesso.' })
  async logBodyweight(
    @CurrentUser('userId') userId: string,
    @Body() dto: LogBodyweightDto
  ) {
    return this.workoutsService.logBodyweight(userId, dto);
  }
}
