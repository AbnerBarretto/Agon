import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Abner Silva' })
  name: string;

  @ApiProperty({ example: 'ab***@agon.app' })
  maskedEmail: string;

  @ApiProperty({ example: 5 })
  currentStreakDays: number;

  @ApiProperty({ example: 14 })
  highestStreakDays: number;

  @ApiProperty({ example: 1 })
  missesThisWeek: number;

  @ApiPropertyOptional({ example: 52 })
  currentWeekNumber?: number;

  @ApiPropertyOptional({ example: 2026 })
  currentYear?: number;

  @ApiPropertyOptional({ example: '2026-12-25' })
  lastWorkoutDate?: string;

  @ApiProperty({ example: '2026-01-10T12:00:00.000Z' })
  createdAt: string;
}
