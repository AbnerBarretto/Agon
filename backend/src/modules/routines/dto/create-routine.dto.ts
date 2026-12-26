import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsOptional,
  IsBoolean,
  Length
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoutineDto {
  @ApiPropertyOptional({ example: 'routine_ppl_01' })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty({ example: 'Push / Pull / Legs', minLength: 2, maxLength: 80 })
  @IsString({ message: 'O nome da rotina deve ser um texto.' })
  @IsNotEmpty({ message: 'O nome da rotina é obrigatório.' })
  @Length(2, 80, { message: 'O nome da rotina deve ter entre 2 e 80 caracteres.' })
  name: string;

  @ApiPropertyOptional({ example: 'Divisão de hipertrofia 6x por semana' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    type: [Object],
    example: [{ id: 'day_a', name: 'Treino A - Push', exercises: [] }]
  })
  @IsArray({ message: 'Os dias da rotina devem ser uma lista válida.' })
  days: any[];

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
