import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards
} from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { LogBodyweightDto } from './dto/log-bodyweight.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('workouts')
@UseGuards(JwtAuthGuard)
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post('session')
  async saveWorkout(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWorkoutDto
  ) {
    return this.workoutsService.saveWorkout(userId, dto);
  }

  @Get('history')
  async getHistory(
    @CurrentUser('userId') userId: string,
    @Query('limit') limit?: string
  ) {
    const numLimit = limit ? parseInt(limit, 10) : 30;
    return this.workoutsService.getHistory(userId, numLimit);
  }

  @Post('bodyweight')
  async logBodyweight(
    @CurrentUser('userId') userId: string,
    @Body() dto: LogBodyweightDto
  ) {
    return this.workoutsService.logBodyweight(userId, dto);
  }
}
