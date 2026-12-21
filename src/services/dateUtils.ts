import type { SupportedLanguage } from '../i18n/types';

/** Compute ISO-8601 week number and year (Monday-Sunday). */
export function getISOWeekNumber(d: Date): { week: number; year: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { week: weekNo, year: date.getUTCFullYear() };
}

/** Return the Monday 00:00:00 start of the week containing `d`. */
export function getStartOfWeek(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

/** Format a Date as `YYYY-MM-DD`. */
export function formatDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Format a `YYYY-MM-DD` date key as a localized relative label. */
export function formatRelativeDate(dateStr?: string, lang: SupportedLanguage = 'pt-BR'): string {
  const isEn = lang === 'en-US';
  const isEs = lang === 'es-ES';
  if (!dateStr) return isEn ? 'Not logged yet' : isEs ? 'Aún no registrado' : 'Ainda não realizado';

  const todayKey = formatDateKey(new Date());
  if (dateStr === todayKey) return isEn ? 'Trained today' : isEs ? 'Entrenado hoy' : 'Treinado hoje';

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === formatDateKey(yesterday)) {
    return isEn ? 'Trained yesterday' : isEs ? 'Entrenado ayer' : 'Treinado ontem';
  }

  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return isEn ? `Last: ${parts[1]}/${parts[2]}` : `Último: ${parts[2]}/${parts[1]}`;
  }
  return dateStr;
}
