import type { Routine } from '../types';
import type {
  AppWorkspaceMode,
  CoachExerciseDefaults,
  CoachProfileSettings,
  CoachRoutineTemplate,
  CoachStudent
} from '../services/coachEngine';
import { buildPhysicalAssessment, type PhysicalAssessment } from '../services/assessmentEngine';
import { formatDateKey } from '../services/dateUtils';

const COACH_STUDENTS_STORAGE_ID = 'agon_coach_students_v1';
const APP_MODE_STORAGE_ID = 'agon_workspace_mode_v1';
const COACH_PROFILE_STORAGE_ID = 'agon_coach_profile_v1';
const COACH_TEMPLATES_STORAGE_ID = 'agon_coach_templates_v1';
const COACH_EXERCISE_DEFAULTS_STORAGE_ID = 'agon_coach_exercise_defaults_v1';

const DEFAULT_COACH_SETTINGS: CoachProfileSettings = {
  whatsapp: '',
  cref: '',
  planName: 'Plano Grátis',
  studentLimit: 3
};

function shiftDaysFrom(base: Date, deltaDays: number): string {
  const next = new Date(base);
  next.setDate(next.getDate() + deltaDays);
  return formatDateKey(next);
}

function createDefaultDemoStudents(coachName: string): CoachStudent[] {
  const now = new Date();
  const todayIso = formatDateKey(now);
  const twoDaysAgo = shiftDaysFrom(now, -2);
  const fiveDaysAgo = shiftDaysFrom(now, -5);
  const fourDaysAgo = shiftDaysFrom(now, -4);

  return [
    {
      id: 'student_lucas',
      name: 'Lucas Ferreira',
      email: 'lucas.ferreira@exemplo.com',
      phone: '5511998421100',
      currentStreakDays: 12,
      lastWorkoutDate: todayIso,
      joinedAt: shiftDaysFrom(now, -45),
      activeRoutine: {
        id: 'coach_routine_lucas_ppl',
        name: 'Hipertrofia PPL 3x',
        description: 'Foco em progressão de carga e controle excêntrico.',
        isActive: true,
        isReadOnlyStructure: true,
        assignedByCoachId: 'coach_local',
        assignedByCoachName: coachName,
        createdAt: shiftDaysFrom(now, -30),
        days: [
          {
            id: 'lucas_day_a',
            name: 'Treino A - Push (Peito, Ombro e Tríceps)',
            exercises: [
              {
                exerciseId: 'supino-reto-barra',
                targetSets: 4,
                targetReps: 8,
                repRange: '8-10',
                targetWeightKg: 70,
                restSeconds: 120,
                coachNote: 'Controlar a descida em 3s e pausar 1s no peito.'
              },
              {
                exerciseId: 'supino-inclinado-halteres',
                targetSets: 3,
                targetReps: 10,
                repRange: '10-12',
                targetWeightKg: 26,
                restSeconds: 90,
                coachNote: 'Banco a 30°, sem bater os halteres no topo.'
              },
              {
                exerciseId: 'elevacao-lateral-halteres',
                targetSets: 4,
                targetReps: 15,
                repRange: '12-15',
                targetWeightKg: 10,
                restSeconds: 60
              }
            ],
            cardios: []
          },
          {
            id: 'lucas_day_b',
            name: 'Treino B - Pull (Costas e Bíceps)',
            exercises: [
              {
                exerciseId: 'puxada-frontal',
                targetSets: 4,
                targetReps: 10,
                repRange: '8-12',
                targetWeightKg: 60,
                restSeconds: 90,
                coachNote: 'Puxar até o queixo fechando as escápulas.'
              },
              {
                exerciseId: 'remada-curvada-barra',
                targetSets: 3,
                targetReps: 10,
                repRange: '8-10',
                targetWeightKg: 55,
                restSeconds: 120
              }
            ],
            cardios: []
          }
        ]
      },
      recentSessions: [
        {
          id: 'sess_lucas_1',
          userId: 'student_lucas',
          routineId: 'coach_routine_lucas_ppl',
          routineDayId: 'lucas_day_a',
          routineName: 'Hipertrofia PPL 3x',
          dayName: 'Treino A - Push (Peito, Ombro e Tríceps)',
          date: todayIso,
          startTime: `${todayIso}T07:10:00.000Z`,
          endTime: `${todayIso}T08:02:00.000Z`,
          durationSeconds: 3120,
          totalVolumeKg: 4680,
          effortFeedback: 'ideal',
          cardios: [],
          exercises: [
            {
              exerciseId: 'supino-reto-barra',
              exerciseName: 'Supino Reto com Barra',
              primaryMuscles: ['chest'],
              coachNote: 'Controlar a descida em 3s e pausar 1s no peito.',
              sets: [
                { setNumber: 1, weightKg: 70, reps: 10, completed: true },
                { setNumber: 2, weightKg: 70, reps: 9, completed: true },
                { setNumber: 3, weightKg: 72.5, reps: 8, completed: true },
                { setNumber: 4, weightKg: 72.5, reps: 8, completed: true }
              ]
            },
            {
              exerciseId: 'supino-inclinado-halteres',
              exerciseName: 'Supino Inclinado com Halteres',
              primaryMuscles: ['chest', 'front_delts'],
              sets: [
                { setNumber: 1, weightKg: 26, reps: 12, completed: true },
                { setNumber: 2, weightKg: 26, reps: 11, completed: true },
                { setNumber: 3, weightKg: 26, reps: 10, completed: true }
              ]
            }
          ]
        },
        {
          id: 'sess_lucas_2',
          userId: 'student_lucas',
          routineId: 'coach_routine_lucas_ppl',
          routineDayId: 'lucas_day_b',
          routineName: 'Hipertrofia PPL 3x',
          dayName: 'Treino B - Pull (Costas e Bíceps)',
          date: twoDaysAgo,
          startTime: `${twoDaysAgo}T18:15:00.000Z`,
          endTime: `${twoDaysAgo}T19:01:00.000Z`,
          durationSeconds: 2760,
          totalVolumeKg: 4050,
          cardios: [],
          exercises: [
            {
              exerciseId: 'puxada-frontal',
              exerciseName: 'Puxada Frontal Aberta',
              primaryMuscles: ['lats'],
              sets: [
                { setNumber: 1, weightKg: 60, reps: 12, completed: true },
                { setNumber: 2, weightKg: 60, reps: 10, completed: true },
                { setNumber: 3, weightKg: 65, reps: 9, completed: true }
              ]
            }
          ]
        }
      ],
      assessments: [
        buildPhysicalAssessment(
          {
            date: shiftDaysFrom(now, -30),
            sex: 'male',
            age: 26,
            weightKg: 79.4,
            heightCm: 178,
            activityLevel: 'moderate',
            protocol: 'pollock3',
            skinfolds: { chest: 12, abdomen: 21, thigh: 16 },
            notes: 'Avaliação inicial de entrada.'
          },
          'assess_lucas_1'
        ),
        buildPhysicalAssessment(
          {
            date: shiftDaysFrom(now, -2),
            sex: 'male',
            age: 26,
            weightKg: 78.2,
            heightCm: 178,
            activityLevel: 'intense',
            protocol: 'pollock3',
            skinfolds: { chest: 10, abdomen: 17, thigh: 14 },
            notes: 'Redução consistente de dobra abdominal com manutenção de força.'
          },
          'assess_lucas_2'
        )
      ]
    },
    {
      id: 'student_mariana',
      name: 'Mariana Costa',
      email: 'mariana.costa@exemplo.com',
      phone: '5511987654321',
      currentStreakDays: 5,
      lastWorkoutDate: twoDaysAgo,
      joinedAt: shiftDaysFrom(now, -28),
      activeRoutine: {
        id: 'coach_routine_mariana_ab',
        name: 'Upper / Lower Feminino',
        description: 'Ênfase em glúteos, posteriores e estabilidade de core.',
        isActive: true,
        isReadOnlyStructure: true,
        assignedByCoachId: 'coach_local',
        assignedByCoachName: coachName,
        createdAt: shiftDaysFrom(now, -20),
        days: [
          {
            id: 'mariana_day_a',
            name: 'Treino A - Inferiores (Glúteo e Posterior)',
            exercises: [
              {
                exerciseId: 'agachamento-livre',
                targetSets: 4,
                targetReps: 10,
                repRange: '8-10',
                targetWeightKg: 50,
                restSeconds: 120,
                coachNote: 'Manter joelhos alinhados e descer abaixo de 90°.'
              }
            ],
            cardios: []
          }
        ]
      },
      recentSessions: [
        {
          id: 'sess_mariana_1',
          userId: 'student_mariana',
          routineId: 'coach_routine_mariana_ab',
          routineDayId: 'mariana_day_a',
          routineName: 'Upper / Lower Feminino',
          dayName: 'Treino A - Inferiores (Glúteo e Posterior)',
          date: twoDaysAgo,
          startTime: `${twoDaysAgo}T09:00:00.000Z`,
          endTime: `${twoDaysAgo}T09:48:00.000Z`,
          durationSeconds: 2880,
          totalVolumeKg: 2100,
          cardios: [],
          exercises: [
            {
              exerciseId: 'agachamento-livre',
              exerciseName: 'Agachamento Livre com Barra',
              primaryMuscles: ['quads', 'glutes'],
              sets: [
                { setNumber: 1, weightKg: 50, reps: 10, completed: true },
                { setNumber: 2, weightKg: 50, reps: 10, completed: true },
                { setNumber: 3, weightKg: 55, reps: 8, completed: true },
                { setNumber: 4, weightKg: 55, reps: 8, completed: true }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'student_rafael',
      name: 'Rafael Mendes',
      email: 'rafael.mendes@exemplo.com',
      phone: '5521991122334',
      currentStreakDays: 0,
      lastWorkoutDate: fiveDaysAgo,
      joinedAt: shiftDaysFrom(now, -60),
      activeRoutine: {
        id: 'coach_routine_rafael_fb',
        name: 'Full Body Recomposição',
        description: '3x na semana para ganho de força e consistência.',
        isActive: true,
        isReadOnlyStructure: true,
        assignedByCoachId: 'coach_local',
        assignedByCoachName: coachName,
        createdAt: shiftDaysFrom(now, -40),
        days: [
          {
            id: 'rafael_day_a',
            name: 'Treino A - Full Body',
            exercises: [
              {
                exerciseId: 'supino-reto-barra',
                targetSets: 3,
                targetReps: 10,
                repRange: '10-12',
                targetWeightKg: 45,
                restSeconds: 90
              }
            ],
            cardios: []
          }
        ]
      },
      recentSessions: [
        {
          id: 'sess_rafael_1',
          userId: 'student_rafael',
          routineId: 'coach_routine_rafael_fb',
          routineDayId: 'rafael_day_a',
          routineName: 'Full Body Recomposição',
          dayName: 'Treino A - Full Body',
          date: fiveDaysAgo,
          startTime: `${fiveDaysAgo}T19:00:00.000Z`,
          endTime: `${fiveDaysAgo}T19:45:00.000Z`,
          durationSeconds: 2700,
          totalVolumeKg: 1350,
          cardios: [],
          exercises: [
            {
              exerciseId: 'supino-reto-barra',
              exerciseName: 'Supino Reto com Barra',
              primaryMuscles: ['chest'],
              sets: [
                { setNumber: 1, weightKg: 45, reps: 10, completed: true },
                { setNumber: 2, weightKg: 45, reps: 10, completed: true },
                { setNumber: 3, weightKg: 45, reps: 10, completed: true }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'student_camila',
      name: 'Camila Rocha',
      email: 'camila.rocha@exemplo.com',
      phone: '5531995544332',
      currentStreakDays: 0,
      lastWorkoutDate: undefined,
      joinedAt: fourDaysAgo,
      activeRoutine: null,
      recentSessions: []
    }
  ];
}

export function getAppWorkspaceMode(): AppWorkspaceMode {
  try {
    const saved = localStorage.getItem(APP_MODE_STORAGE_ID);
    return saved === 'coach' ? 'coach' : 'student';
  } catch {
    return 'student';
  }
}

export function setAppWorkspaceMode(mode: AppWorkspaceMode): void {
  try {
    localStorage.setItem(APP_MODE_STORAGE_ID, mode);
  } catch {
    // ignore storage quota errors
  }
}

export function getCoachStudents(coachName = 'Personal'): CoachStudent[] {
  try {
    const raw = localStorage.getItem(COACH_STUDENTS_STORAGE_ID);
    if (raw) {
      const parsed = JSON.parse(raw) as CoachStudent[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to seed
  }
  const seeded = createDefaultDemoStudents(coachName);
  saveCoachStudents(seeded);
  return seeded;
}

export function saveCoachStudents(students: CoachStudent[]): void {
  try {
    localStorage.setItem(COACH_STUDENTS_STORAGE_ID, JSON.stringify(students));
  } catch {
    // ignore storage quota errors
  }
}

export function addCoachStudent(
  students: CoachStudent[],
  input: { name: string; phone?: string; email?: string }
): CoachStudent[] {
  const newStudent: CoachStudent = {
    id: `student_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim(),
    phone: input.phone?.replace(/\D/g, '') || undefined,
    email: input.email?.trim() || undefined,
    currentStreakDays: 0,
    lastWorkoutDate: undefined,
    activeRoutine: null,
    recentSessions: [],
    joinedAt: formatDateKey(new Date())
  };
  const updated = [newStudent, ...students];
  saveCoachStudents(updated);
  return updated;
}

export function removeCoachStudent(students: CoachStudent[], studentId: string): CoachStudent[] {
  const updated = students.filter((s) => s.id !== studentId);
  saveCoachStudents(updated);
  return updated;
}

export function assignRoutineToStudent(
  students: CoachStudent[],
  studentId: string,
  routine: Routine,
  coachName: string
): CoachStudent[] {
  const publishedRoutine: Routine = {
    ...routine,
    isActive: true,
    isReadOnlyStructure: true,
    assignedByCoachId: routine.assignedByCoachId || 'coach_local',
    assignedByCoachName: coachName
  };
  const updated = students.map((student) =>
    student.id === studentId ? { ...student, activeRoutine: publishedRoutine } : student
  );
  saveCoachStudents(updated);
  return updated;
}

export function getCoachProfileSettings(): CoachProfileSettings {
  try {
    const raw = localStorage.getItem(COACH_PROFILE_STORAGE_ID);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CoachProfileSettings>;
      return {
        whatsapp: parsed.whatsapp ?? DEFAULT_COACH_SETTINGS.whatsapp,
        cref: parsed.cref ?? DEFAULT_COACH_SETTINGS.cref,
        planName: parsed.planName || DEFAULT_COACH_SETTINGS.planName,
        studentLimit:
          typeof parsed.studentLimit === 'number' && parsed.studentLimit > 0
            ? parsed.studentLimit
            : DEFAULT_COACH_SETTINGS.studentLimit
      };
    }
  } catch {
    // fallback to defaults
  }
  return { ...DEFAULT_COACH_SETTINGS };
}

export function saveCoachProfileSettings(settings: CoachProfileSettings): void {
  try {
    localStorage.setItem(COACH_PROFILE_STORAGE_ID, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function addStudentAssessment(
  students: CoachStudent[],
  studentId: string,
  assessment: PhysicalAssessment
): CoachStudent[] {
  const updated = students.map((student) =>
    student.id === studentId
      ? { ...student, assessments: [assessment, ...(student.assessments || [])] }
      : student
  );
  saveCoachStudents(updated);
  return updated;
}

function createDefaultTemplates(): CoachRoutineTemplate[] {
  const todayIso = formatDateKey(new Date());
  return [
    {
      id: 'tpl_ppl_hypertrophy',
      name: 'PPL Hipertrofia 3x',
      category: 'Hipertrofia',
      description: 'Divisão clássica Push / Pull / Legs focada em progressão de carga.',
      createdAt: todayIso,
      days: [
        {
          id: 'tpl_ppl_a',
          name: 'Treino A - Push',
          exercises: [
            { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 8, repRange: '8-10', restSeconds: 120, coachNote: 'Controlar a excêntrica em 3s.' },
            { exerciseId: 'supino-inclinado-halteres', targetSets: 3, targetReps: 10, repRange: '10-12', restSeconds: 90 },
            { exerciseId: 'elevacao-lateral-halteres', targetSets: 4, targetReps: 15, repRange: '12-15', restSeconds: 60 }
          ],
          cardios: []
        },
        {
          id: 'tpl_ppl_b',
          name: 'Treino B - Pull',
          exercises: [
            { exerciseId: 'puxada-frontal', targetSets: 4, targetReps: 10, repRange: '8-12', restSeconds: 90 },
            { exerciseId: 'remada-curvada-barra', targetSets: 3, targetReps: 10, repRange: '8-10', restSeconds: 120 }
          ],
          cardios: []
        },
        {
          id: 'tpl_ppl_c',
          name: 'Treino C - Legs',
          exercises: [
            { exerciseId: 'agachamento-livre', targetSets: 4, targetReps: 8, repRange: '6-8', restSeconds: 150 },
            { exerciseId: 'leg-press-45', targetSets: 3, targetReps: 12, repRange: '10-12', restSeconds: 90 }
          ],
          cardios: []
        }
      ]
    },
    {
      id: 'tpl_upper_lower_fem',
      name: 'Upper / Lower Feminino',
      category: 'Glúteos & Inferiores',
      description: 'Ênfase em glúteos, posteriores e postura de superiores.',
      createdAt: todayIso,
      days: [
        {
          id: 'tpl_ul_a',
          name: 'Treino A - Inferiores',
          exercises: [
            { exerciseId: 'agachamento-livre', targetSets: 4, targetReps: 10, repRange: '8-10', restSeconds: 120 },
            { exerciseId: 'leg-press-45', targetSets: 3, targetReps: 12, repRange: '10-12', restSeconds: 90 }
          ],
          cardios: []
        },
        {
          id: 'tpl_ul_b',
          name: 'Treino B - Superiores',
          exercises: [
            { exerciseId: 'puxada-frontal', targetSets: 3, targetReps: 12, repRange: '10-12', restSeconds: 75 },
            { exerciseId: 'elevacao-lateral-halteres', targetSets: 3, targetReps: 15, repRange: '12-15', restSeconds: 60 }
          ],
          cardios: []
        }
      ]
    },
    {
      id: 'tpl_fullbody_iniciante',
      name: 'Full Body Iniciante 3x',
      category: 'Adaptação',
      description: 'Base neuromotora e aprendizagem técnica para alunos iniciantes.',
      createdAt: todayIso,
      days: [
        {
          id: 'tpl_fb_a',
          name: 'Treino A - Corpo Todo',
          exercises: [
            { exerciseId: 'supino-reto-barra', targetSets: 3, targetReps: 12, repRange: '10-12', restSeconds: 90 },
            { exerciseId: 'puxada-frontal', targetSets: 3, targetReps: 12, repRange: '10-12', restSeconds: 90 },
            { exerciseId: 'leg-press-45', targetSets: 3, targetReps: 12, repRange: '12-15', restSeconds: 90 }
          ],
          cardios: []
        }
      ]
    }
  ];
}

export function getCoachTemplates(): CoachRoutineTemplate[] {
  try {
    const raw = localStorage.getItem(COACH_TEMPLATES_STORAGE_ID);
    if (raw) {
      const parsed = JSON.parse(raw) as CoachRoutineTemplate[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to seed
  }
  const seeded = createDefaultTemplates();
  saveCoachTemplates(seeded);
  return seeded;
}

export function saveCoachTemplates(templates: CoachRoutineTemplate[]): void {
  try {
    localStorage.setItem(COACH_TEMPLATES_STORAGE_ID, JSON.stringify(templates));
  } catch {
    // ignore storage quota errors
  }
}

export function getCoachExerciseDefaults(): Record<string, CoachExerciseDefaults> {
  try {
    const raw = localStorage.getItem(COACH_EXERCISE_DEFAULTS_STORAGE_ID);
    if (raw) {
      return JSON.parse(raw) as Record<string, CoachExerciseDefaults>;
    }
  } catch {
    // ignore
  }
  return {};
}

export function saveCoachExerciseDefaults(
  map: Record<string, CoachExerciseDefaults>
): void {
  try {
    localStorage.setItem(COACH_EXERCISE_DEFAULTS_STORAGE_ID, JSON.stringify(map));
  } catch {
    // ignore
  }
}
