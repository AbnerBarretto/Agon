import type { UserProfile, WorkoutSession } from '../types';
import type { SupportedLanguage } from '../i18n/types';
import type { NotificationPreferences } from '../infra/preferencesRepo';
import { computeStreakStatus } from './streakEngine';
import { formatDateKey } from './dateUtils';

export const STREAK_REMINDER_NOTIFICATION_IDS = [4201, 4202, 4203, 4204] as const;

export type ReminderTier = 'gentle' | 'streak_risk' | 'comeback' | 'weekly';

export interface ScheduledReminderPlan {
  id: number;
  tier: ReminderTier;
  title: string;
  body: string;
  scheduleAt: Date;
}

export interface InAppStreakAlert {
  severity: 'urgent' | 'gentle';
  title: string;
  body: string;
  daysSinceLastWorkout: number;
  currentStreakDays: number;
  shieldsRemaining: number;
}

/**
 * Computes full calendar days elapsed since the user's most recent workout session.
 * Returns null if the user has never logged a workout.
 */
export function getDaysSinceLastWorkout(
  user: UserProfile | null,
  sessions: WorkoutSession[],
  now: Date = new Date()
): number | null {
  const validDates = sessions
    .map((s) => s.date)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));

  if (user?.lastWorkoutDate && /^\d{4}-\d{2}-\d{2}$/.test(user.lastWorkoutDate)) {
    validDates.push(user.lastWorkoutDate);
  }

  if (validDates.length === 0) return null;

  validDates.sort();
  const lastDateKey = validDates[validDates.length - 1];
  const lastDate = new Date(`${lastDateKey}T00:00:00`);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = todayStart.getTime() - lastDate.getTime();
  return Math.max(0, Math.round(diffMs / 86400000));
}

function getFirstName(user: UserProfile | null): string {
  const raw = user?.name?.trim();
  if (!raw) return '';
  return raw.split(/\s+/)[0] || '';
}

function buildScheduleDate(baseDate: Date, offsetDays: number, hour: number, minute: number): Date {
  const target = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays,
    hour,
    minute,
    0,
    0
  );
  return target;
}

interface CopyPack {
  gentleTitle: (name: string) => string;
  gentleBodyWithStreak: (streak: number, days: number) => string;
  gentleBodyNoStreak: (days: number) => string;
  riskTitle: (streak: number) => string;
  riskBodyWithStreak: (streak: number) => string;
  riskBodyNoStreak: () => string;
  comebackTitle: (name: string) => string;
  comebackBody: (days: number) => string;
  weeklyTitle: () => string;
  weeklyBody: () => string;
  inAppUrgentTitle: (streak: number) => string;
  inAppUrgentBody: (streak: number) => string;
  inAppGentleTitle: (days: number) => string;
  inAppGentleBodyWithStreak: (streak: number, shields: number) => string;
  inAppGentleBodyNoStreak: () => string;
  testTitle: () => string;
  testBody: (name: string, streak: number) => string;
}

const COPY_BY_LANG: Record<SupportedLanguage, CopyPack> = {
  'pt-BR': {
    gentleTitle: (name) => (name ? `Bora treinar, ${name}? 💪` : 'Bora treinar hoje? 💪'),
    gentleBodyWithStreak: (streak, days) =>
      `Faz ${days} ${days === 1 ? 'dia' : 'dias'} desde seu último treino. Proteja sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} hoje!`,
    gentleBodyNoStreak: (days) =>
      `Faz ${days} ${days === 1 ? 'dia' : 'dias'} desde seu último treino. Que tal retomar o ritmo hoje no Agon?`,
    riskTitle: (streak) =>
      streak > 0
        ? `⚠️ Sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} está em risco!`
        : '🔥 Não perca o ritmo nos treinos!',
    riskBodyWithStreak: (streak) =>
      `Você usou seus dias de descanso da semana. Treine hoje para não perder sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}!`,
    riskBodyNoStreak: () =>
      'Sentimos sua falta na academia! Um treino rápido hoje já coloca você de volta no jogo.',
    comebackTitle: (name) => (name ? `Hora de voltar, ${name} 🔥` : 'Hora de voltar ao Agon 🔥'),
    comebackBody: (days) =>
      `Já faz ${days} dias desde seu último treino. Comece leve hoje e reconstrua sua consistência!`,
    weeklyTitle: () => 'Nova semana, novo começo 🏋️',
    weeklyBody: () =>
      'Faz uma semana sem treinos registrados. Sua ficha está pronta e te esperando no Agon!',
    inAppUrgentTitle: (streak) =>
      `Sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} pode acabar hoje!`,
    inAppUrgentBody: (streak) =>
      `Seus dias de tolerância da semana acabaram. Faça um treino hoje para salvar sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}.`,
    inAppGentleTitle: (days) =>
      `Faz ${days} ${days === 1 ? 'dia' : 'dias'} desde seu último treino`,
    inAppGentleBodyWithStreak: (streak, shields) =>
      `Você ainda tem ${shields} ${shields === 1 ? 'dia de descanso restante' : 'dias de descanso restantes'} na semana para manter sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}.`,
    inAppGentleBodyNoStreak: () =>
      'Que tal iniciar uma nova sequência hoje? Um treino curto já conta!',
    testTitle: () => '⚠️ Olha a sua sequência no Agon!',
    testBody: (name, streak) =>
      streak > 0
        ? `${name ? `${name}, ` : ''}sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} está ativa! Quando ficar tempo sem ir, avisaremos por aqui.`
        : `${name ? `${name}, ` : ''}seus lembretes inteligentes de treino e sequência estão ativos no Agon! 💪`
  },
  'en-US': {
    gentleTitle: (name) => (name ? `Time to train, ${name}? 💪` : 'Time to train today? 💪'),
    gentleBodyWithStreak: (streak, days) =>
      `It's been ${days} ${days === 1 ? 'day' : 'days'} since your last workout. Keep your ${streak}-day streak alive today!`,
    gentleBodyNoStreak: (days) =>
      `It's been ${days} ${days === 1 ? 'day' : 'days'} since your last session. Ready to get back on track?`,
    riskTitle: (streak) =>
      streak > 0 ? `⚠️ Your ${streak}-day streak is at risk!` : '🔥 Keep your momentum going!',
    riskBodyWithStreak: (streak) =>
      `You've used your weekly rest buffer. Log a workout today to save your ${streak}-day streak!`,
    riskBodyNoStreak: () =>
      'We miss you at the gym! Even a quick session today gets your momentum back.',
    comebackTitle: (name) => (name ? `Ready for a comeback, ${name}? 🔥` : 'Ready for a comeback? 🔥'),
    comebackBody: (days) =>
      `It's been ${days} days since your last workout. Start light today and rebuild your consistency!`,
    weeklyTitle: () => 'New week, fresh start 🏋️',
    weeklyBody: () =>
      "It's been a week since your last logged workout. Your routine is ready whenever you are!",
    inAppUrgentTitle: (streak) => `Your ${streak}-day streak is on the line today!`,
    inAppUrgentBody: (streak) =>
      `You have no weekly rest days left. Finish a workout today to protect your ${streak}-day streak.`,
    inAppGentleTitle: (days) => `${days} ${days === 1 ? 'day' : 'days'} since your last workout`,
    inAppGentleBodyWithStreak: (streak, shields) =>
      `You have ${shields} weekly rest ${shields === 1 ? 'day' : 'days'} left to keep your ${streak}-day streak safe.`,
    inAppGentleBodyNoStreak: () =>
      'Start a fresh streak today — even a short session counts!',
    testTitle: () => '⚠️ Don’t lose your Agon streak!',
    testBody: (name, streak) =>
      streak > 0
        ? `${name ? `${name}, ` : ''}your ${streak}-day streak is live! We’ll nudge you before it’s at risk.`
        : `${name ? `${name}, ` : ''}your smart workout & streak reminders are active in Agon! 💪`
  },
  'es-ES': {
    gentleTitle: (name) => (name ? `¿Vamos a entrenar, ${name}? 💪` : '¿Entrenamos hoy? 💪'),
    gentleBodyWithStreak: (streak, days) =>
      `Han pasado ${days} ${days === 1 ? 'día' : 'días'} desde tu último entreno. ¡Protege tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} hoy!`,
    gentleBodyNoStreak: (days) =>
      `Han pasado ${days} ${days === 1 ? 'día' : 'días'} desde tu última sesión. ¿Retomamos el ritmo hoy?`,
    riskTitle: (streak) =>
      streak > 0
        ? `⚠️ ¡Tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} está en riesgo!`
        : '🔥 ¡No pierdas el ritmo!',
    riskBodyWithStreak: (streak) =>
      `Ya usaste tus días de descanso de la semana. ¡Entrena hoy para no perder tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}!`,
    riskBodyNoStreak: () =>
      '¡Te extrañamos en el gimnasio! Un entrenamiento rápido hoy te devuelve al juego.',
    comebackTitle: (name) => (name ? `Hora de volver, ${name} 🔥` : 'Hora de volver a Agon 🔥'),
    comebackBody: (days) =>
      `Han pasado ${days} días desde tu último entrenamiento. ¡Empieza suave hoy y recupera tu constancia!`,
    weeklyTitle: () => 'Nueva semana, nuevo comienzo 🏋️',
    weeklyBody: () =>
      'Hace una semana sin entrenamientos registrados. ¡Tu rutina te está esperando en Agon!',
    inAppUrgentTitle: (streak) =>
      `¡Tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} puede terminar hoy!`,
    inAppUrgentBody: (streak) =>
      `Ya no quedan días de descanso esta semana. Haz un entrenamiento hoy para salvar tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}.`,
    inAppGentleTitle: (days) =>
      `Hace ${days} ${days === 1 ? 'día' : 'días'} desde tu último entrenamiento`,
    inAppGentleBodyWithStreak: (streak, shields) =>
      `Te ${shields === 1 ? 'queda 1 día' : `quedan ${shields} días`} de descanso esta semana para mantener tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}.`,
    inAppGentleBodyNoStreak: () =>
      '¿Qué tal iniciar una nueva racha hoy? ¡Un entrenamiento corto ya cuenta!',
    testTitle: () => '⚠️ ¡Cuida tu racha en Agon!',
    testBody: (name, streak) =>
      streak > 0
        ? `${name ? `${name}, ` : ''}tu racha de ${streak} ${streak === 1 ? 'día' : 'días'} está activa. Te avisaremos antes de que corra peligro.`
        : `${name ? `${name}, ` : ''}tus recordatorios inteligentes de entrenamiento y racha están activos en Agon. 💪`
  }
};

export function buildTestNotificationContent(
  user: UserProfile | null,
  lang: SupportedLanguage = 'pt-BR'
): { title: string; body: string } {
  const copy = COPY_BY_LANG[lang] || COPY_BY_LANG['pt-BR'];
  return {
    title: copy.testTitle(),
    body: copy.testBody(getFirstName(user), user?.currentStreakDays || 0)
  };
}

/**
 * Pure planner that computes the upcoming tiered local notifications
 * anchored to the user's last workout date (or today if no workouts yet).
 * Only returns notifications strictly in the future relative to `now`.
 */
export function buildStreakReminderPlan(
  user: UserProfile | null,
  sessions: WorkoutSession[],
  prefs: NotificationPreferences,
  lang: SupportedLanguage = 'pt-BR',
  now: Date = new Date()
): ScheduledReminderPlan[] {
  if (!prefs.enabled || !user) return [];

  const copy = COPY_BY_LANG[lang] || COPY_BY_LANG['pt-BR'];
  const firstName = getFirstName(user);
  const streakStatus = computeStreakStatus(user, sessions, lang, now);
  const streak = streakStatus.currentStreakDays;
  const daysSince = getDaysSinceLastWorkout(user, sessions, now);

  // Anchor day: the user's last workout date if available, otherwise today.
  const anchorDate =
    daysSince !== null
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSince)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const gentleOffset = prefs.inactivityDaysThreshold; // 1, 2, or 3 days after last workout
  const riskOffset = Math.max(gentleOffset + 1, 3); // Day 3 (or gentle + 1) when shields are exhausted
  const comebackOffset = Math.max(riskOffset + 2, 5);
  const weeklyOffset = 7;

  const candidates: Array<{
    id: number;
    tier: ReminderTier;
    offsetDays: number;
    title: string;
    body: string;
    include: boolean;
  }> = [
    {
      id: STREAK_REMINDER_NOTIFICATION_IDS[0],
      tier: 'gentle',
      offsetDays: gentleOffset,
      title: copy.gentleTitle(firstName),
      body:
        streak > 0
          ? copy.gentleBodyWithStreak(streak, gentleOffset)
          : copy.gentleBodyNoStreak(gentleOffset),
      include: true
    },
    {
      id: STREAK_REMINDER_NOTIFICATION_IDS[1],
      tier: 'streak_risk',
      offsetDays: riskOffset,
      title: copy.riskTitle(streak),
      body: streak > 0 ? copy.riskBodyWithStreak(streak) : copy.riskBodyNoStreak(),
      include: prefs.streakRiskAlerts
    },
    {
      id: STREAK_REMINDER_NOTIFICATION_IDS[2],
      tier: 'comeback',
      offsetDays: comebackOffset,
      title: copy.comebackTitle(firstName),
      body: copy.comebackBody(comebackOffset),
      include: true
    },
    {
      id: STREAK_REMINDER_NOTIFICATION_IDS[3],
      tier: 'weekly',
      offsetDays: weeklyOffset,
      title: copy.weeklyTitle(),
      body: copy.weeklyBody(),
      include: true
    }
  ];

  const plan: ScheduledReminderPlan[] = [];
  const minFutureMs = now.getTime() + 60_000; // at least 1 minute in the future

  for (const item of candidates) {
    if (!item.include) continue;
    const scheduleAt = buildScheduleDate(
      anchorDate,
      item.offsetDays,
      prefs.reminderHour,
      prefs.reminderMinute
    );
    if (scheduleAt.getTime() > minFutureMs) {
      plan.push({
        id: item.id,
        tier: item.tier,
        title: item.title,
        body: item.body,
        scheduleAt
      });
    }
  }

  // If the user has already been away for 7+ days, schedule a fresh comeback nudge for the next occurrence of reminderHour
  if (plan.length === 0) {
    let nextDate = buildScheduleDate(now, 0, prefs.reminderHour, prefs.reminderMinute);
    if (nextDate.getTime() <= minFutureMs) {
      nextDate = buildScheduleDate(now, 1, prefs.reminderHour, prefs.reminderMinute);
    }
    const elapsed = daysSince !== null ? Math.max(daysSince, prefs.inactivityDaysThreshold) : 7;
    plan.push({
      id: STREAK_REMINDER_NOTIFICATION_IDS[2],
      tier: 'comeback',
      title: copy.comebackTitle(firstName),
      body: copy.comebackBody(elapsed),
      scheduleAt: nextDate
    });
  }

  return plan;
}

/**
 * Pure evaluator for the in-app Streak Alert banner shown on the Today (WorkoutTab) screen
 * when the user hasn't trained today and is approaching or at risk of losing their streak.
 */
export function computeInAppStreakAlert(
  user: UserProfile | null,
  sessions: WorkoutSession[],
  prefs: NotificationPreferences,
  lang: SupportedLanguage = 'pt-BR',
  now: Date = new Date()
): InAppStreakAlert | null {
  if (!user || !prefs.enabled) return null;

  const todayKey = formatDateKey(now);
  const trainedToday = sessions.some((s) => s.date === todayKey) || user.lastWorkoutDate === todayKey;
  if (trainedToday) return null;

  const daysSince = getDaysSinceLastWorkout(user, sessions, now);
  if (daysSince === null || daysSince < 1) return null;

  const streakStatus = computeStreakStatus(user, sessions, lang, now);
  const copy = COPY_BY_LANG[lang] || COPY_BY_LANG['pt-BR'];

  // Urgent: active streak and 0 weekly shields left
  if (prefs.streakRiskAlerts && streakStatus.currentStreakDays > 0 && streakStatus.shieldsRemaining === 0) {
    return {
      severity: 'urgent',
      title: copy.inAppUrgentTitle(streakStatus.currentStreakDays),
      body: copy.inAppUrgentBody(streakStatus.currentStreakDays),
      daysSinceLastWorkout: daysSince,
      currentStreakDays: streakStatus.currentStreakDays,
      shieldsRemaining: 0
    };
  }

  // Gentle: user reached their configured inactivity threshold
  if (daysSince >= prefs.inactivityDaysThreshold) {
    return {
      severity: 'gentle',
      title: copy.inAppGentleTitle(daysSince),
      body:
        streakStatus.currentStreakDays > 0
          ? copy.inAppGentleBodyWithStreak(streakStatus.currentStreakDays, streakStatus.shieldsRemaining)
          : copy.inAppGentleBodyNoStreak(),
      daysSinceLastWorkout: daysSince,
      currentStreakDays: streakStatus.currentStreakDays,
      shieldsRemaining: streakStatus.shieldsRemaining
    };
  }

  return null;
}
