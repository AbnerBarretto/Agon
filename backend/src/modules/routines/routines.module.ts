import { Module } from '@nestjs/common';
import { RoutinesController } from './routines.controller';
import { RoutinesService } from './routines.service';
import { DatabaseService } from '../../database/database.service';

@Module({
  controllers: [RoutinesController],
  providers: [RoutinesService, DatabaseService],
  exports: [RoutinesService]
})
export class RoutinesModule {}
