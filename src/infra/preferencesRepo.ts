import type { SupportedLanguage } from '../i18n/types';
import { AgonIndexedDB } from '../services/indexedDb';

export type ThemeMode = 'light' | 'dark';

export interface NotificationPreferences {
  enabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  inactivityDaysThreshold: 1 | 2 | 3;
  streakRiskAlerts: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: true,
  reminderHour: 18,
  reminderMinute: 0,
  inactivityDaysThreshold: 2,
  streakRiskAlerts: true
};

export const THEME_STORAGE_KEY = 'agon_theme_mode';
export const LANGUAGE_STORAGE_KEY = 'agon_language';
export const NOTIFICATIONS_STORAGE_KEY = 'agon_notification_prefs';

/**
 * Infrastructure repository for UI preferences (theme + language) and DOM metadata sync.
 */
export const PreferencesRepo = {
  getTheme(): ThemeMode {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  },

  setTheme(theme: ThemeMode): void {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    this.syncDocumentTheme(theme);
    void AgonIndexedDB.setMeta('theme', theme);
  },

  applySavedTheme(): void {
    this.syncDocumentTheme(this.getTheme());
  },

  syncDocumentTheme(theme: ThemeMode): void {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', theme);
    const schemeValue = theme === 'light' ? 'only light' : 'dark';
    document.documentElement.style.colorScheme = schemeValue;

    const themeColor = theme === 'dark' ? '#09090B' : '#FFFFFF';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', themeColor);
    });
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (schemeMeta) {
      schemeMeta.setAttribute('content', schemeValue);
    }
  },

  getLanguage(): SupportedLanguage {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'pt-BR' || saved === 'en-US' || saved === 'es-ES') return saved;
    }
    if (typeof navigator !== 'undefined') {
      const navLang = navigator.language?.toLowerCase() || '';
      if (navLang.startsWith('en')) return 'en-US';
      if (navLang.startsWith('es')) return 'es-ES';
    }
    return 'pt-BR';
  },

  setLanguage(lang: SupportedLanguage): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
    this.syncDocumentLanguage(lang);
    void AgonIndexedDB.setMeta('language', lang);
  },

  applySavedLanguage(): void {
    this.syncDocumentLanguage(this.getLanguage());
  },

  syncDocumentLanguage(lang: SupportedLanguage): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
  },

  getNotificationPreferences(): NotificationPreferences {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
          const hour =
            typeof parsed.reminderHour === 'number' && parsed.reminderHour >= 0 && parsed.reminderHour <= 23
              ? Math.floor(parsed.reminderHour)
              : DEFAULT_NOTIFICATION_PREFERENCES.reminderHour;
          const minute =
            typeof parsed.reminderMinute === 'number' && parsed.reminderMinute >= 0 && parsed.reminderMinute <= 59
              ? Math.floor(parsed.reminderMinute)
              : DEFAULT_NOTIFICATION_PREFERENCES.reminderMinute;
          const threshold =
            parsed.inactivityDaysThreshold === 1 ||
            parsed.inactivityDaysThreshold === 2 ||
            parsed.inactivityDaysThreshold === 3
              ? parsed.inactivityDaysThreshold
              : DEFAULT_NOTIFICATION_PREFERENCES.inactivityDaysThreshold;

          return {
            enabled:
              typeof parsed.enabled === 'boolean'
                ? parsed.enabled
                : DEFAULT_NOTIFICATION_PREFERENCES.enabled,
            reminderHour: hour,
            reminderMinute: minute,
            inactivityDaysThreshold: threshold,
            streakRiskAlerts:
              typeof parsed.streakRiskAlerts === 'boolean'
                ? parsed.streakRiskAlerts
                : DEFAULT_NOTIFICATION_PREFERENCES.streakRiskAlerts
          };
        } catch {
          return { ...DEFAULT_NOTIFICATION_PREFERENCES };
        }
      }
    }
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  },

  setNotificationPreferences(prefs: NotificationPreferences): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(prefs));
    }
    void AgonIndexedDB.setMeta('notificationPrefs', prefs);
  }
};
