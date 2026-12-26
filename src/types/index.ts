// Tipos fundamentais do Agon

export type MuscleGroup = 
  | 'chest'          // Peitoral
  | 'front_delts'   // Deltoides Anteriores
  | 'side_delts'    // Deltoides Laterais
  | 'rear_delts'    // Deltoides Posteriores
  | 'biceps'         // Bíceps
  | 'triceps'        // Tríceps
  | 'forearms'       // Antebraços
  | 'abs'            // Abdômen
  | 'obliques'       // Oblíquos
  | 'traps'          // Trapézio
  | 'lats'           // Dorsais / Costas
  | 'lower_back'     // Lombar
  | 'glutes'         // Glúteos
  | 'quads'          // Quadríceps
  | 'hamstrings'     // Isquiotibiais / Posterior
  | 'calves';        // Panturrilhas

export type MuscleView = 'anterior' | 'posterior';

export interface MuscleInfo {
  id: MuscleGroup;
  namePt: string;
  view: MuscleView;
  area: string;
}

export type CardioIntensity = 'leve' | 'moderado' | 'intenso';

export type CardioType = 
  | 'esteira'
  | 'bicicleta'
  | 'eliptico'
  | 'escada'
  | 'remo'
  | 'pular_corda'
  | 'outro';

export interface ExerciseDefinition {
  id: string;
  name: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  category: 'peito' | 'costas' | 'ombros' | 'bracos' | 'pernas' | 'core';
  equipment?: 'barra' | 'halteres' | 'polia' | 'maquina' | 'peso_corporal';
  defaultSets: number;
  defaultReps: number;
  isCustom?: boolean;
}

export interface CardioDefinition {
  id: string;
  name: string;
  type: CardioType;
  defaultDurationMinutes: number;
  defaultDistanceKm?: number;
  defaultIntensity: CardioIntensity;
  icon?: string;
  isCustom?: boolean;
}

export interface RoutineSetTarget {
  setNumber: number;
  weightKg?: number;
  reps?: number;
}

export interface RoutineExerciseConfig {
  exerciseId: string;
  customName?: string;
  targetSets: number;
  targetReps: number;
  repRange?: string;
  targetWeightKg?: number;
  restSeconds?: number;
  coachNote?: string;
  sets?: RoutineSetTarget[];
}

export interface RoutineCardioConfig {
  cardioId: string;
  name: string;
  durationMinutes: number;
  distanceKm?: number;
  intensity: CardioIntensity;
  notes?: string;
}

export interface RoutineDay {
  id: string;
  name: string; // Ex: "Treino A - Peito e Tríceps"
  exercises: RoutineExerciseConfig[];
  cardios: RoutineCardioConfig[];
}

export interface Routine {
  id: string;
  name: string; // Ex: "Hipertrofia ABC"
  description?: string;
  days: RoutineDay[];
  isActive?: boolean;
  assignedByCoachId?: string;
  assignedByCoachName?: string;
  isReadOnlyStructure?: boolean;
  createdAt: string;
}

export type WorkoutSetType = 'normal' | 'warmup' | 'failure' | 'dropset';

export interface WorkoutSetRecord {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
  isWarmup?: boolean;
  setType?: WorkoutSetType;
  rpe?: number;
  distanceKm?: number;
  durationSeconds?: number;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  sets: WorkoutSetRecord[];
  notes?: string;
  coachNote?: string;
  supersetId?: string;
}

export interface WorkoutCardioLog {
  cardioId: string;
  name: string;
  durationMinutes: number;
  distanceKm?: number;
  intensity: CardioIntensity;
  completed: boolean;
}

export type WorkoutEffortFeedback = 'easy' | 'ideal' | 'hard';

export interface WorkoutSession {
  id: string;
  userId: string;
  routineId?: string;
  routineDayId?: string;
  routineName?: string;
  dayName: string;
  date: string; // ISO YYYY-MM-DD
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationSeconds: number;
  exercises: WorkoutExerciseLog[];
  cardios: WorkoutCardioLog[];
  totalVolumeKg: number; // Volume Load: sum of (sets x reps x kg)
  userBodyweightKg?: number; // Pesagem diária opcional
  effortFeedback?: WorkoutEffortFeedback;
  notes?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  currentStreakDays: number;
  highestStreakDays: number;
  missesThisWeek: number; // Max 2 misses per week tolerance
  currentWeekNumber: number;
  currentYear: number;
  createdAt: string;
  lastWorkoutDate?: string;
  privacyAcceptedAt?: string;
  privacyPolicyVersion?: string;
}

export interface MuscleFatigueVolume {
  totalSets: number;
  totalVolumeKg: number;
  lastTrainedDate: string;
  intensityScore: number; // 0 to 1 for heatmap color
}
