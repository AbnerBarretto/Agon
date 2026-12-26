import { IsNumber, IsNotEmpty, IsString, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LogBodyweightDto {
  @ApiProperty({ example: 78.4, minimum: 20, maximum: 400 })
  @IsNumber({}, { message: 'O peso deve ser um valor numérico.' })
  @IsNotEmpty({ message: 'O peso corporal é obrigatório.' })
  @Min(20, { message: 'O peso mínimo aceito é 20kg.' })
  @Max(400, { message: 'O peso máximo aceito é 400kg.' })
  weightKg: number;

  @ApiPropertyOptional({ example: '2026-12-25', description: 'Data no formato YYYY-MM-DD' })
  @IsString({ message: 'A data deve ser informada no formato YYYY-MM-DD.' })
  @IsOptional()
  date?: string;
}
