import { describe, it, expect } from 'vitest';
import {
  buildRoutineFromSessions,
  exportSessionsToHevyCsv,
  exportSessionsToAgonCsv,
  inferMuscleGroups,
  parseCsvWorkoutSessions
} from './workoutCsv';
import type { ExerciseDefinition, WorkoutSession } from '../types';

const sampleExercises: ExerciseDefinition[] = [
  {
    id: 'supino-reto-barra',
    name: 'Supino Reto com Barra',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    category: 'peito',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'agachamento-livre',
    name: 'Agachamento Livre',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    category: 'pernas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 8
  }
];

const sampleSession: WorkoutSession = {
  id: 'sess_1',
  userId: 'user_1',
  routineId: 'routine_1',
  routineDayId: 'day_1',
  routineName: 'ABC',
  dayName: 'Peito e Tríceps',
  date: '2026-12-18',
  startTime: '2026-12-18T14:00:00.000Z',
  endTime: '2026-12-18T14:55:00.000Z',
  durationSeconds: 3300,
  totalVolumeKg: 1400,
  notes: 'Treino forte, carga subiu',
  exercises: [
    {
      exerciseId: 'supino-reto-barra',
      exerciseName: 'Supino Reto com Barra',
      primaryMuscles: ['chest'],
      sets: [
        { setNumber: 0, reps: 12, weightKg: 40, completed: true, isWarmup: true },
        { setNumber: 1, reps: 10, weightKg: 70, completed: true, isWarmup: false },
        { setNumber: 2, reps: 10, weightKg: 70, completed: true, isWarmup: false }
      ]
    }
  ],
  cardios: []
};

describe('workoutCsv (Hevy & Agon CSV export/import)', () => {
  it('exports sessions in Hevy CSV format and round-trips them back into WorkoutSession[]', () => {
    const csv = exportSessionsToHevyCsv([sampleSession]);
    const lines = csv.trim().split(/\r?\n/);

    expect(lines[0]).toBe(
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe'
    );
    expect(lines).toHaveLength(4); // header + 3 sets
    expect(lines[1]).toContain('Peito e Tríceps');
    expect(lines[1]).toContain('warmup');
    expect(lines[2]).toContain('normal');

    const parsed = parseCsvWorkoutSessions(csv, 'user_1', sampleExercises);
    expect(parsed.format).toBe('hevy');
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.sessions[0].dayName).toBe('Peito e Tríceps');
    expect(parsed.sessions[0].date).toBe('2026-12-18');
    expect(parsed.sessions[0].exercises).toHaveLength(1);
    expect(parsed.sessions[0].exercises[0].exerciseId).toBe('supino-reto-barra');
    expect(parsed.sessions[0].exercises[0].sets).toHaveLength(3);
    expect(parsed.sessions[0].exercises[0].sets[0].isWarmup).toBe(true);
    expect(parsed.sessions[0].exercises[0].sets[1].weightKg).toBe(70);
    expect(parsed.sessions[0].totalVolumeKg).toBe(1400);
  });

  it('imports official Hevy export with English dates, quoted commas, lbs conversion, and exercise aliases', () => {
    const hevySample = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Push Day, Heavy","19 Dec 2026, 14:00","19 Dec 2026, 15:00","Good session","Bench Press (Barbell)",,,0,warmup,40,12,,,',
      '"Push Day, Heavy","19 Dec 2026, 14:00","19 Dec 2026, 15:00","Good session","Bench Press (Barbell)",,,1,normal,80,8,,,8.5',
      '"Leg Day","20 Dec 2026, 10:00","20 Dec 2026, 10:45",,"Squat (Barbell)",,,0,normal,100,5,,,'
    ].join('\n');

    const parsed = parseCsvWorkoutSessions(hevySample, 'user_2', sampleExercises);
    expect(parsed.format).toBe('hevy');
    expect(parsed.sessions).toHaveLength(2);

    const push = parsed.sessions.find((s) => s.dayName === 'Push Day, Heavy')!;
    expect(push.date).toBe('2026-12-19');
    expect(push.durationSeconds).toBe(3600);
    expect(push.notes).toBe('Good session');
    expect(push.exercises[0].exerciseId).toBe('supino-reto-barra');
    expect(push.exercises[0].sets[0].isWarmup).toBe(true);
    expect(push.exercises[0].sets[1].weightKg).toBe(80);
    expect(push.totalVolumeKg).toBe(80 * 8);

    const legs = parsed.sessions.find((s) => s.dayName === 'Leg Day')!;
    expect(legs.exercises[0].exerciseId).toBe('agachamento-livre');
    expect(legs.totalVolumeKg).toBe(500);
    expect(push.exercises[0].sets[1].rpe).toBe(8.5);
  });

  it('preserves failure, dropset, rpe, exercise_notes, superset_id, distance_km, and duration_seconds', () => {
    const richCsv = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Pull","19 Dec 2026, 14:00","19 Dec 2026, 14:50","Focus day","Cable Lateral Raise (Custom)",A,"Control eccentric",0,failure,12,15,,,9.5',
      '"Pull","19 Dec 2026, 14:00","19 Dec 2026, 14:50","Focus day","Cable Lateral Raise (Custom)",A,"Control eccentric",1,dropset,8,12,,,8',
      '"Pull","19 Dec 2026, 14:00","19 Dec 2026, 14:50","Focus day","Treadmill Run",,,0,normal,0,0,2.5,600,'
    ].join('\n');

    const parsed = parseCsvWorkoutSessions(richCsv, 'u1', sampleExercises);
    expect(parsed.discoveredExercises).toHaveLength(2);
    const raise = parsed.sessions[0].exercises[0];
    expect(raise.supersetId).toBe('A');
    expect(raise.notes).toBe('Control eccentric');
    expect(raise.primaryMuscles).toEqual(['side_delts']);
    expect(raise.sets[0].setType).toBe('failure');
    expect(raise.sets[0].rpe).toBe(9.5);
    expect(raise.sets[1].setType).toBe('dropset');

    const cardio = parsed.sessions[0].exercises[1];
    expect(cardio.sets[0].distanceKm).toBe(2.5);
    expect(cardio.sets[0].durationSeconds).toBe(600);

    // Round-trip preserves all rich fields
    const exported = exportSessionsToHevyCsv(parsed.sessions);
    const reparsed = parseCsvWorkoutSessions(exported, 'u1', sampleExercises);
    expect(reparsed.sessions[0].exercises[0].supersetId).toBe('A');
    expect(reparsed.sessions[0].exercises[0].notes).toBe('Control eccentric');
    expect(reparsed.sessions[0].exercises[0].sets[0].setType).toBe('failure');
    expect(reparsed.sessions[0].exercises[0].sets[0].rpe).toBe(9.5);
    expect(reparsed.sessions[0].exercises[1].sets[0].distanceKm).toBe(2.5);
    expect(reparsed.sessions[0].exercises[1].sets[0].durationSeconds).toBe(600);
  });

  it('infers muscle groups accurately for unknown exercises', () => {
    expect(inferMuscleGroups('Leg Press Machine').primaryMuscles).toEqual(['quads']);
    expect(inferMuscleGroups('Triceps Rope Pushdown').primaryMuscles).toEqual(['triceps']);
    expect(inferMuscleGroups('Standing Calf Raise').primaryMuscles).toEqual(['calves']);
    expect(inferMuscleGroups('Hip Thrust').primaryMuscles).toEqual(['glutes']);
    expect(inferMuscleGroups('Seated Cable Row').primaryMuscles).toEqual(['lats']);
    expect(inferMuscleGroups('Incline Hammer Curl').primaryMuscles).toEqual(['biceps']);
  });

  it('builds a Routine with days from the most recent session of each workout title', () => {
    const multiDayCsv = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Push","10 Dec 2026, 10:00","10 Dec 2026, 10:45",,"Bench Press (Barbell)",,,0,normal,60,10,,,',
      '"Push","17 Dec 2026, 10:00","17 Dec 2026, 10:45",,"Bench Press (Barbell)",,,0,warmup,40,12,,,',
      '"Push","17 Dec 2026, 10:00","17 Dec 2026, 10:45",,"Bench Press (Barbell)",,,1,normal,70,8,,,',
      '"Push","17 Dec 2026, 10:00","17 Dec 2026, 10:45",,"Bench Press (Barbell)",,,2,normal,75,6,,,',
      '"Legs","18 Dec 2026, 10:00","18 Dec 2026, 10:45",,"Squat (Barbell)",,,0,normal,100,5,,,'
    ].join('\n');

    const parsed = parseCsvWorkoutSessions(multiDayCsv, 'u1', sampleExercises);
    const { routine, newDaysCount } = buildRoutineFromSessions(parsed.sessions, 'hevy', []);
    expect(newDaysCount).toBe(2);
    expect(routine.id).toBe('routine_imported_hevy');
    expect(routine.isActive).toBe(true);
    expect(routine.days).toHaveLength(2);

    const pushDay = routine.days.find((d) => d.name === 'Push')!;
    expect(pushDay.exercises[0].targetSets).toBe(2); // working sets only from Dec 17
    expect(pushDay.exercises[0].targetWeightKg).toBe(75);
    expect(pushDay.exercises[0].targetReps).toBe(6);
    expect(pushDay.exercises[0].sets).toEqual([
      { setNumber: 1, weightKg: 70, reps: 8 },
      { setNumber: 2, weightKg: 75, reps: 6 }
    ]);
  });

  it('parses Spanish Hevy CSV exports (dates, set types, and exercises) and localizes to target Agon language', () => {
    const spanishCsv = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Empuje","19 ene 2026, 10:00","19 ene 2026, 10:50","Buen entreno","Press de Banca (Barra)",,,0,calentamiento,40,12,,,',
      '"Empuje","19 ene 2026, 10:00","19 ene 2026, 10:50","Buen entreno","Press de Banca (Barra)",,,1,fallo,80,8,,,9.5',
      '"Piernas","20 dic 2026, 09:00","20 dic 2026, 09:45",,"Sentadilla Libre",,,0,normal,100,5,,,'
    ].join('\n');

    const parsedToPt = parseCsvWorkoutSessions(
      spanishCsv,
      'u1',
      sampleExercises,
      (id, fallback) => ({ 'supino-reto-barra': 'Supino Reto com Barra', 'agachamento-livre': 'Agachamento Livre' }[id] || fallback)
    );
    expect(parsedToPt.format).toBe('hevy');
    expect(parsedToPt.sessions).toHaveLength(2);
    expect(parsedToPt.sessions[0].date).toBe('2026-01-19');
    expect(parsedToPt.sessions[0].exercises[0].exerciseId).toBe('supino-reto-barra');
    expect(parsedToPt.sessions[0].exercises[0].exerciseName).toBe('Supino Reto com Barra');
    expect(parsedToPt.sessions[0].exercises[0].sets[0].isWarmup).toBe(true);
    expect(parsedToPt.sessions[0].exercises[0].sets[1].setType).toBe('failure');
    expect(parsedToPt.sessions[1].date).toBe('2026-12-20');
    expect(parsedToPt.sessions[1].exercises[0].exerciseId).toBe('agachamento-livre');
    expect(parsedToPt.sessions[1].exercises[0].exerciseName).toBe('Agachamento Livre');

    // Spanish muscle inference for unknown exercises
    expect(inferMuscleGroups('Prensa de Piernas Máquina').primaryMuscles).toEqual(['quads']);
    expect(inferMuscleGroups('Elevación de Gemelos Máquina').primaryMuscles).toEqual(['calves']);
    expect(inferMuscleGroups('Jalón al Pecho Estrecho').primaryMuscles).toEqual(['lats']);
    expect(inferMuscleGroups('Curl de Bíceps Inclinado').primaryMuscles).toEqual(['biceps']);
  });

  it('exports and imports Agon spreadsheet CSV with UTF-8 BOM and semicolon support', () => {
    const csv = exportSessionsToAgonCsv([sampleSession]);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const parsed = parseCsvWorkoutSessions(csv, 'user_1', sampleExercises);
    expect(parsed.format).toBe('agon');
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.sessions[0].exercises[0].sets).toHaveLength(3);
    expect(parsed.sessions[0].totalVolumeKg).toBe(1400);

    // Also supports semicolon-separated Excel CSV
    const semicolonCsv = csv.replace(/,/g, ';');
    const parsedSemicolon = parseCsvWorkoutSessions(semicolonCsv, 'user_1', sampleExercises);
    expect(parsedSemicolon.sessions).toHaveLength(1);
  });

  it('recognizes header-only Hevy CSV and Portuguese month abbreviations with dots', () => {
    const headerOnly =
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe';
    const emptyParsed = parseCsvWorkoutSessions(headerOnly, 'user_1', sampleExercises);
    expect(emptyParsed.format).toBe('hevy');
    expect(emptyParsed.sessions).toHaveLength(0);

    const ptDateCsv = [
      headerOnly,
      '"Treino A","20 dez. 2026, 14:30","20 dez. 2026, 15:15","","Supino Reto com Barra",,,0,normal,60,10,,,'
    ].join('\n');
    const ptParsed = parseCsvWorkoutSessions(ptDateCsv, 'user_1', sampleExercises);
    expect(ptParsed.format).toBe('hevy');
    expect(ptParsed.sessions).toHaveLength(1);
    expect(ptParsed.sessions[0].date).toBe('2026-12-20');
  });

  it('returns empty sessions for malformed or non-workout CSV', () => {
    const parsed = parseCsvWorkoutSessions('foo,bar\n1,2', 'user_1', sampleExercises);
    expect(parsed.sessions).toHaveLength(0);
  });

  it('neutralizes CSV formula injection payloads on export', () => {
    const maliciousSession = {
      ...sampleSession,
      dayName: '=CMD|" /C calc"!A0',
      notes: '@SUM(1+1)',
    };
    const csv = exportSessionsToAgonCsv([maliciousSession]);
    expect(csv).toContain("'=CMD|");
    expect(csv).toContain("'@SUM(1+1)");
  });
});
