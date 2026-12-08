export class UserResponseDto {
  id: string;
  name: string;
  maskedEmail: string;
  currentStreakDays: number;
  highestStreakDays: number;
  missesThisWeek: number;
  currentWeekNumber?: number;
  currentYear?: number;
  lastWorkoutDate?: string;
  createdAt: string;
}
