import { beforeEach, describe, expect, it } from 'vitest';
import { PreferencesRepo } from './preferencesRepo';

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
});
