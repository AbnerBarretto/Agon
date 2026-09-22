import { Module } from '@nestjs/common';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';
import { DatabaseService } from '../../database/database.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [WorkoutsController],
  providers: [WorkoutsService, DatabaseService],
  exports: [WorkoutsService]
})
export class WorkoutsModule {}
