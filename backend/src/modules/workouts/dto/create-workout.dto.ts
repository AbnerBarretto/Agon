import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsArray,
  IsOptional,
  Min
} from 'class-validator';

export class CreateWorkoutDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString()
  @IsOptional()
  routineId?: string;

  @IsString()
  @IsOptional()
  routineDayId?: string;

  @IsString()
  @IsOptional()
  routineName?: string;

  @IsString({ message: 'O nome do dia do treino é obrigatório.' })
  @IsNotEmpty()
  dayName: string;

  @IsString({ message: 'A data do treino é obrigatória (formato YYYY-MM-DD).' })
  @IsNotEmpty()
  date: string;

  @IsString()
  @IsNotEmpty()
  startTime: string;

  @IsString()
  @IsNotEmpty()
  endTime: string;

  @IsNumber()
  @Min(0)
  durationSeconds: number;

  @IsArray({ message: 'A lista de exercícios deve ser um array válido.' })
  exercises: any[];

  @IsArray()
  @IsOptional()
  cardios?: any[];

  @IsNumber()
  @IsOptional()
  totalVolumeKg?: number;

  @IsNumber()
  @IsOptional()
  @Min(20, { message: 'O peso corporal deve ser de no mínimo 20kg.' })
  userBodyweightKg?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
