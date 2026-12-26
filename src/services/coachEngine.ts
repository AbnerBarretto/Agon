import type { Routine, WorkoutSession } from '../types';
import type { PhysicalAssessment } from './assessmentEngine';

function parseIsoDay(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export type AppWorkspaceMode = 'student' | 'coach';

export type CoachNavSection = 'students' | 'templates' | 'activity' | 'exercises';

export type CoachStudentFilter = 'all' | 'trained_today' | 'inactive_3d' | 'no_routine';

export type CoachStudentStatus = 'trained_today' | 'active' | 'inactive_3d' | 'never';

export interface CoachProfileSettings {
  whatsapp: string;
  cref: string;
  planName: string;
  studentLimit: number;
}

export interface CoachDashboardCounts {
  active: number;
  trainedToday: number;
  inactive3d: number;
  noRoutine: number;
}

export interface CoachActivityItem {
  studentId: string;
  studentName: string;
  session: WorkoutSession;
}

export interface CoachStudent {
  id: string;
  name: string;
  email?: string;
  phone?: string; // Somente dígitos com DDI, ex: "5511999998888"
  avatarUrl?: string;
  currentStreakDays: number;
  lastWorkoutDate?: string; // YYYY-MM-DD
  activeRoutine: Routine | null;
  recentSessions: WorkoutSession[];
  assessments?: PhysicalAssessment[];
  joinedAt: string;
}

export interface CoachRoutineTemplate {
  id: string;
  name: string;
  description?: string;
  category?: string;
  days: Routine['days'];
  createdAt: string;
}

export interface CoachExerciseDefaults {
  defaultNote?: string;
  videoUrl?: string;
}

export interface ExerciseProgressionPoint {
  date: string;
  bestWeightKg: number;
  estimated1RM: number;
}

export interface StudentExerciseProgression {
  exerciseId: string;
  exerciseName: string;
  latestWeightKg: number;
  latestEstimated1RM: number;
  deltaWeightKg: number;
  points: ExerciseProgressionPoint[];
}

/**
 * Extracts up to 2 uppercase initials from a student's display name.
 */
export function getStudentInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Returns non-negative integer days between an ISO YYYY-MM-DD date and todayIso.
 */
export function getDaysSinceDate(isoDate: string | undefined, todayIso: string): number | null {
  if (!isoDate) return null;
  const target = parseIsoDay(isoDate);
  const today = parseIsoDay(todayIso);
  const diffMs = today.getTime() - target.getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

/**
 * Classifies a student's training activity status for visual badges and filtering.
 */
export function getStudentStatus(student: CoachStudent, todayIso: string): CoachStudentStatus {
  const days = getDaysSinceDate(student.lastWorkoutDate, todayIso);
  if (days === null) return 'never';
  if (days === 0) return 'trained_today';
  if (days >= 3) return 'inactive_3d';
  return 'active';
}

/**
 * Formats the relative last-workout label in PT-BR for the student list.
 */
export function formatLastWorkoutLabel(daysSince: number | null): string {
  if (daysSince === null) return 'Sem treinos';
  if (daysSince === 0) return 'Hoje';
  if (daysSince === 1) return 'Ontem';
  return `Há ${daysSince} dias`;
}

/**
 * Filters and sorts coach students by search query and quick status pill.
 */
export function filterCoachStudents(
  students: CoachStudent[],
  searchQuery: string,
  filter: CoachStudentFilter,
  todayIso: string
): CoachStudent[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return students.filter((student) => {
    if (normalizedQuery) {
      const nameMatch = student.name.toLowerCase().includes(normalizedQuery);
      const routineMatch = student.activeRoutine?.name.toLowerCase().includes(normalizedQuery) ?? false;
      if (!nameMatch && !routineMatch) return false;
    }

    const status = getStudentStatus(student, todayIso);

    switch (filter) {
      case 'trained_today':
        return status === 'trained_today';
      case 'inactive_3d':
        return status === 'inactive_3d';
      case 'no_routine':
        return student.activeRoutine === null;
      case 'all':
      default:
        return true;
    }
  });
}

/**
 * Counts students who have an active routine or trained within the last 7 days.
 */
export function countActiveStudents(students: CoachStudent[], todayIso: string): number {
  return students.filter((student) => {
    const days = getDaysSinceDate(student.lastWorkoutDate, todayIso);
    return student.activeRoutine !== null || (days !== null && days <= 7);
  }).length;
}

/**
 * Builds a shareable unique invite link for the personal trainer.
 */
export function buildCoachInviteLink(coachName: string, origin = 'https://noxarfit.app'): string {
  const slug = coachName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'personal';
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/app?convite=${slug}`;
}

/**
 * Builds a WhatsApp share URL (`wa.me`) with a ready-to-send invite message.
 */
export function buildWhatsAppInviteUrl(inviteLink: string, coachName: string): string {
  const text = `Olá! Sou ${coachName} e agora vamos acompanhar seus treinos pelo NoxarFit. Acesse seu convite por aqui: ${inviteLink}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Builds a direct WhatsApp chat URL for a specific student.
 */
export function buildStudentWhatsAppUrl(phone: string | undefined, studentName: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const text = `Olá ${studentName.split(' ')[0]}, tudo bem? Passando para acompanhar seu treino no NoxarFit!`;
  if (digits) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Returns true when a routine was assigned by a personal trainer and its structure
 * must remain read-only on the student side.
 */
export function isRoutineStructureLocked(routine?: Routine | null): boolean {
  return Boolean(routine?.isReadOnlyStructure || routine?.assignedByCoachId);
}

/**
 * Computes the 4 actionable KPI counts for the Mini-Dashboard on the Students tab.
 */
export function computeCoachDashboardCounts(
  students: CoachStudent[],
  todayIso: string
): CoachDashboardCounts {
  let trainedToday = 0;
  let inactive3d = 0;
  let noRoutine = 0;

  for (const student of students) {
    const status = getStudentStatus(student, todayIso);
    if (status === 'trained_today') trainedToday += 1;
    if (status === 'inactive_3d') inactive3d += 1;
    if (student.activeRoutine === null) noRoutine += 1;
  }

  return {
    active: countActiveStudents(students, todayIso),
    trainedToday,
    inactive3d,
    noRoutine
  };
}

/**
 * Aggregates and sorts all students' completed workout sessions chronologically (newest first).
 */
export function buildCoachActivityFeed(students: CoachStudent[]): CoachActivityItem[] {
  const items: CoachActivityItem[] = [];
  for (const student of students) {
    for (const session of student.recentSessions) {
      items.push({
        studentId: student.id,
        studentName: student.name,
        session
      });
    }
  }
  return items.sort((a, b) => {
    const timeA = Date.parse(a.session.endTime || a.session.date) || 0;
    const timeB = Date.parse(b.session.endTime || b.session.date) || 0;
    return timeB - timeA;
  });
}

/**
 * Computes a clamped 0..100 fill percentage for the compact plan usage progress bar.
 */
export function computePlanUsagePercent(activeCount: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((activeCount / limit) * 100)));
}

/**
 * Formats slug-like exercise identifiers (e.g. "puxada-frontal") into Title Case ("Puxada Frontal").
 * Preserves already-formatted catalog names untouched.
 */
export function formatExerciseDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';
  if (!/[-_]/.test(trimmed) || /[A-ZÀ-Ý]/.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Estimates 1RM via Epley formula for completed sets.
 */
export function estimateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Aggregates per-exercise load & 1RM progression across a student's completed sessions.
 */
export function computeStudentExerciseProgression(
  sessions: WorkoutSession[]
): StudentExerciseProgression[] {
  const chronological = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const map = new Map<string, { name: string; points: ExerciseProgressionPoint[] }>();

  for (const session of chronological) {
    for (const ex of session.exercises) {
      const completedSets = ex.sets.filter((s) => s.completed && s.weightKg > 0 && s.reps > 0);
      if (completedSets.length === 0) continue;

      let bestWeight = 0;
      let best1RM = 0;
      for (const s of completedSets) {
        if (s.weightKg > bestWeight) bestWeight = s.weightKg;
        const est = estimateEpley1RM(s.weightKg, s.reps);
        if (est > best1RM) best1RM = est;
      }

      const existing = map.get(ex.exerciseId) || {
        name: formatExerciseDisplayName(ex.exerciseName),
        points: []
      };
      existing.points.push({
        date: session.date,
        bestWeightKg: bestWeight,
        estimated1RM: best1RM
      });
      map.set(ex.exerciseId, existing);
    }
  }

  return Array.from(map.entries())
    .map(([exerciseId, entry]) => {
      const latest = entry.points[entry.points.length - 1];
      const first = entry.points[0];
      return {
        exerciseId,
        exerciseName: entry.name,
        latestWeightKg: latest.bestWeightKg,
        latestEstimated1RM: latest.estimated1RM,
        deltaWeightKg: Math.round((latest.bestWeightKg - first.bestWeightKg) * 10) / 10,
        points: entry.points
      };
    })
    .sort((a, b) => b.points.length - a.points.length || b.latestWeightKg - a.latestWeightKg);
}
