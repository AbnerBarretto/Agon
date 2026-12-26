import { describe, it, expect } from 'vitest';
import {
  buildCoachActivityFeed,
  buildCoachInviteLink,
  buildStudentWhatsAppUrl,
  buildWhatsAppInviteUrl,
  computeCoachDashboardCounts,
  computePlanUsagePercent,
  computeStudentExerciseProgression,
  countActiveStudents,
  estimateEpley1RM,
  filterCoachStudents,
  formatExerciseDisplayName,
  formatLastWorkoutLabel,
  getDaysSinceDate,
  getStudentInitials,
  getStudentStatus,
  isRoutineStructureLocked,
  type CoachStudent
} from './coachEngine';

const sampleStudents: CoachStudent[] = [
  {
    id: 's1',
    name: 'Lucas Ferreira',
    currentStreakDays: 10,
    lastWorkoutDate: '2026-12-26',
    joinedAt: '2026-11-01',
    activeRoutine: {
      id: 'r1',
      name: 'Push Pull Legs',
      days: [],
      createdAt: '2026-11-01',
      isReadOnlyStructure: true
    },
    recentSessions: []
  },
  {
    id: 's2',
    name: 'Mariana',
    currentStreakDays: 2,
    lastWorkoutDate: '2026-12-24',
    joinedAt: '2026-11-10',
    activeRoutine: {
      id: 'r2',
      name: 'Upper Lower',
      days: [],
      createdAt: '2026-11-10'
    },
    recentSessions: []
  },
  {
    id: 's3',
    name: 'Rafael Mendes',
    currentStreakDays: 0,
    lastWorkoutDate: '2026-12-20',
    joinedAt: '2026-10-01',
    activeRoutine: {
      id: 'r3',
      name: 'Full Body',
      days: [],
      createdAt: '2026-10-01'
    },
    recentSessions: []
  },
  {
    id: 's4',
    name: 'Camila Rocha',
    currentStreakDays: 0,
    lastWorkoutDate: undefined,
    joinedAt: '2026-12-22',
    activeRoutine: null,
    recentSessions: []
  }
];

describe('coachEngine', () => {
  it('extracts initials cleanly for multi-word, single-word, and empty names', () => {
    expect(getStudentInitials('Lucas Ferreira')).toBe('LF');
    expect(getStudentInitials('Mariana')).toBe('MA');
    expect(getStudentInitials('   ')).toBe('AL');
  });

  it('computes days since date and classifies student statuses', () => {
    const today = '2026-12-26';
    expect(getDaysSinceDate(undefined, today)).toBeNull();
    expect(getDaysSinceDate('2026-12-26', today)).toBe(0);
    expect(getDaysSinceDate('2026-12-20', today)).toBe(6);

    expect(getStudentStatus(sampleStudents[0], today)).toBe('trained_today');
    expect(getStudentStatus(sampleStudents[1], today)).toBe('active');
    expect(getStudentStatus(sampleStudents[2], today)).toBe('inactive_3d');
    expect(getStudentStatus(sampleStudents[3], today)).toBe('never');
  });

  it('formats relative last-workout labels in PT-BR', () => {
    expect(formatLastWorkoutLabel(null)).toBe('Sem treinos');
    expect(formatLastWorkoutLabel(0)).toBe('Hoje');
    expect(formatLastWorkoutLabel(1)).toBe('Ontem');
    expect(formatLastWorkoutLabel(5)).toBe('Há 5 dias');
  });

  it('filters students by search query and quick status pills', () => {
    const today = '2026-12-26';
    expect(filterCoachStudents(sampleStudents, '', 'all', today)).toHaveLength(4);
    expect(filterCoachStudents(sampleStudents, '', 'trained_today', today).map((s) => s.id)).toEqual(['s1']);
    expect(filterCoachStudents(sampleStudents, '', 'inactive_3d', today).map((s) => s.id)).toEqual(['s3']);
    expect(filterCoachStudents(sampleStudents, '', 'no_routine', today).map((s) => s.id)).toEqual(['s4']);
    expect(filterCoachStudents(sampleStudents, 'upper', 'all', today).map((s) => s.id)).toEqual(['s2']);
    expect(filterCoachStudents(sampleStudents, 'camila', 'all', today).map((s) => s.id)).toEqual(['s4']);
  });

  it('counts active students and builds invite + WhatsApp URLs', () => {
    expect(countActiveStudents(sampleStudents, '2026-12-26')).toBe(3);

    const link = buildCoachInviteLink('João Silva', 'https://noxarfit.app/');
    expect(link).toBe('https://noxarfit.app/app?convite=joao-silva');
    expect(buildCoachInviteLink('   ')).toBe('https://noxarfit.app/app?convite=personal');

    const waInvite = buildWhatsAppInviteUrl(link, 'João Silva');
    expect(waInvite).toContain('https://wa.me/?text=');
    expect(waInvite).toContain(encodeURIComponent(link));

    expect(buildStudentWhatsAppUrl('55 (11) 99999-8888', 'Lucas Ferreira')).toContain(
      'https://wa.me/5511999998888?text='
    );
    expect(buildStudentWhatsAppUrl(undefined, 'Lucas Ferreira')).toContain('https://wa.me/?text=');
  });

  it('detects read-only coach-assigned routines', () => {
    expect(isRoutineStructureLocked(null)).toBe(false);
    expect(isRoutineStructureLocked(sampleStudents[0].activeRoutine)).toBe(true);
    expect(isRoutineStructureLocked(sampleStudents[1].activeRoutine)).toBe(false);
    expect(
      isRoutineStructureLocked({
        id: 'r_coach',
        name: 'Coach Plan',
        days: [],
        createdAt: '2026-12-26',
        assignedByCoachId: 'coach_1'
      })
    ).toBe(true);
  });

  it('computes mini-dashboard KPI counts, activity feed ordering, and plan usage percent', () => {
    const counts = computeCoachDashboardCounts(sampleStudents, '2026-12-26');
    expect(counts).toEqual({
      active: 3,
      trainedToday: 1,
      inactive3d: 1,
      noRoutine: 1
    });

    expect(computePlanUsagePercent(2, 3)).toBe(67);
    expect(computePlanUsagePercent(5, 3)).toBe(100);
    expect(computePlanUsagePercent(2, 0)).toBe(0);

    const studentsWithSessions: CoachStudent[] = [
      {
        ...sampleStudents[0],
        recentSessions: [
          {
            id: 'old_sess',
            userId: 's1',
            dayName: 'Push Antigo',
            date: '2026-12-20',
            startTime: '2026-12-20T08:00:00.000Z',
            endTime: '2026-12-20T08:50:00.000Z',
            durationSeconds: 3000,
            exercises: [],
            cardios: [],
            totalVolumeKg: 2500
          }
        ]
      },
      {
        ...sampleStudents[1],
        recentSessions: [
          {
            id: 'new_sess',
            userId: 's2',
            dayName: 'Lower Recente',
            date: '2026-12-26',
            startTime: '2026-12-26T09:00:00.000Z',
            endTime: '2026-12-26T09:45:00.000Z',
            durationSeconds: 2700,
            exercises: [],
            cardios: [],
            totalVolumeKg: 3200
          }
        ]
      }
    ];

    const feed = buildCoachActivityFeed(studentsWithSessions);
    expect(feed.map((i) => i.session.id)).toEqual(['new_sess', 'old_sess']);

    expect(formatExerciseDisplayName('puxada-frontal')).toBe('Puxada Frontal');
    expect(formatExerciseDisplayName('remada_curvada-barra')).toBe('Remada Curvada Barra');
    expect(formatExerciseDisplayName('Supino Reto com Barra')).toBe('Supino Reto com Barra');
    expect(formatExerciseDisplayName('   ')).toBe('');

    expect(estimateEpley1RM(100, 1)).toBe(100);
    expect(estimateEpley1RM(100, 10)).toBe(133.3);
    expect(estimateEpley1RM(0, 10)).toBe(0);

    const progression = computeStudentExerciseProgression([
      {
        id: 'p1',
        userId: 's1',
        dayName: 'Push',
        date: '2026-12-10',
        startTime: '2026-12-10T08:00:00.000Z',
        endTime: '2026-12-10T08:45:00.000Z',
        durationSeconds: 2700,
        totalVolumeKg: 1000,
        cardios: [],
        exercises: [
          {
            exerciseId: 'supino-reto-barra',
            exerciseName: 'supino-reto-barra',
            primaryMuscles: ['chest'],
            sets: [{ setNumber: 1, weightKg: 60, reps: 10, completed: true }]
          }
        ]
      },
      {
        id: 'p2',
        userId: 's1',
        dayName: 'Push',
        date: '2026-12-26',
        startTime: '2026-12-26T08:00:00.000Z',
        endTime: '2026-12-26T08:45:00.000Z',
        durationSeconds: 2700,
        totalVolumeKg: 1200,
        cardios: [],
        exercises: [
          {
            exerciseId: 'supino-reto-barra',
            exerciseName: 'supino-reto-barra',
            primaryMuscles: ['chest'],
            sets: [{ setNumber: 1, weightKg: 70, reps: 8, completed: true }]
          }
        ]
      }
    ]);
    expect(progression).toHaveLength(1);
    expect(progression[0].latestWeightKg).toBe(70);
    expect(progression[0].deltaWeightKg).toBe(10);
  });
});
