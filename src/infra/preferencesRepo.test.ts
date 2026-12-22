import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATIONS_STORAGE_KEY,
  PreferencesRepo
} from './preferencesRepo';

describe('PreferencesRepo (infra)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML =
      '<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="only light">';
  });

  it('persists and syncs light/dark theme to document attributes and meta tags', () => {
    expect(PreferencesRepo.getTheme()).toBe('light');

    PreferencesRepo.setTheme('dark');
    expect(PreferencesRepo.getTheme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#09090B');

    PreferencesRepo.setTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe('only light');
  });

  it('persists pt-BR, en-US, and es-ES languages and updates document.documentElement.lang', () => {
    PreferencesRepo.setLanguage('es-ES');
    expect(PreferencesRepo.getLanguage()).toBe('es-ES');
    expect(document.documentElement.lang).toBe('es-ES');

    PreferencesRepo.setLanguage('en-US');
    expect(PreferencesRepo.getLanguage()).toBe('en-US');
    expect(document.documentElement.lang).toBe('en-US');
  });

  it('persists notification preferences and falls back safely on invalid or corrupted storage', () => {
    expect(PreferencesRepo.getNotificationPreferences()).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);

    PreferencesRepo.setNotificationPreferences({
      enabled: false,
      reminderHour: 20,
      reminderMinute: 30,
      inactivityDaysThreshold: 3,
      streakRiskAlerts: false
    });
    expect(PreferencesRepo.getNotificationPreferences()).toEqual({
      enabled: false,
      reminderHour: 20,
      reminderMinute: 30,
      inactivityDaysThreshold: 3,
      streakRiskAlerts: false
    });

    // Out-of-range values fall back to defaults
    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify({
        enabled: 'yes',
        reminderHour: 99,
        reminderMinute: -5,
        inactivityDaysThreshold: 9,
        streakRiskAlerts: null
      })
    );
    expect(PreferencesRepo.getNotificationPreferences()).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);

    // Corrupted JSON falls back to defaults
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, '{invalid');
    expect(PreferencesRepo.getNotificationPreferences()).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
  });
});
