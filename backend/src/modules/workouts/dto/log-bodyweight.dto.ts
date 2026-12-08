import { IsNumber, IsNotEmpty, IsString, IsOptional, Min, Max } from 'class-validator';

export class LogBodyweightDto {
  @IsNumber({}, { message: 'O peso deve ser um valor numérico.' })
  @IsNotEmpty({ message: 'O peso corporal é obrigatório.' })
  @Min(20, { message: 'O peso mínimo aceito é 20kg.' })
  @Max(400, { message: 'O peso máximo aceito é 400kg.' })
  weightKg: number;

  @IsString({ message: 'A data deve ser informada no formato YYYY-MM-DD.' })
  @IsOptional()
  date?: string;
}
