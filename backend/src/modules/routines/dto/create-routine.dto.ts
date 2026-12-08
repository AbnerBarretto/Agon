import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsOptional,
  IsBoolean,
  Length
} from 'class-validator';

export class CreateRoutineDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString({ message: 'O nome da rotina deve ser um texto.' })
  @IsNotEmpty({ message: 'O nome da rotina é obrigatório.' })
  @Length(2, 80, { message: 'O nome da rotina deve ter entre 2 e 80 caracteres.' })
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray({ message: 'Os dias da rotina devem ser uma lista válida.' })
  days: any[];

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
