import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsArray,
  IsOptional,
  Min
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkoutDto {
  @ApiPropertyOptional({ example: 'session_20261225_01' })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiPropertyOptional({ example: 'routine_ppl_01' })
  @IsString()
  @IsOptional()
  routineId?: string;

  @ApiPropertyOptional({ example: 'day_a' })
  @IsString()
  @IsOptional()
  routineDayId?: string;

  @ApiPropertyOptional({ example: 'Push / Pull / Legs' })
  @IsString()
  @IsOptional()
  routineName?: string;

  @ApiProperty({ example: 'Treino A - Push' })
  @IsString({ message: 'O nome do dia do treino é obrigatório.' })
  @IsNotEmpty()
  dayName: string;

  @ApiProperty({ example: '2026-12-25', description: 'Data no formato YYYY-MM-DD' })
  @IsString({ message: 'A data do treino é obrigatória (formato YYYY-MM-DD).' })
  @IsNotEmpty()
  date: string;

  @ApiProperty({ example: '2026-12-25T18:00:00.000Z' })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ example: '2026-12-25T19:05:00.000Z' })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiProperty({ example: 3900, minimum: 0 })
  @IsNumber()
  @Min(0)
  durationSeconds: number;

  @ApiProperty({ type: [Object], example: [{ name: 'Supino Reto', sets: [] }] })
  @IsArray({ message: 'A lista de exercícios deve ser um array válido.' })
  exercises: any[];

  @ApiPropertyOptional({ type: [Object], example: [] })
  @IsArray()
  @IsOptional()
  cardios?: any[];

  @ApiPropertyOptional({ example: 8450 })
  @IsNumber()
  @IsOptional()
  totalVolumeKg?: number;

  @ApiPropertyOptional({ example: 78.5, minimum: 20 })
  @IsNumber()
  @IsOptional()
  @Min(20, { message: 'O peso corporal deve ser de no mínimo 20kg.' })
  userBodyweightKg?: number;

  @ApiPropertyOptional({ example: 'Boa progressão de carga no supino.' })
  @IsString()
  @IsOptional()
  notes?: string;
}
