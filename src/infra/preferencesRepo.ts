import type { SupportedLanguage } from '../i18n/types';
import { AgonIndexedDB } from '../services/indexedDb';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'agon_theme_mode';
export const LANGUAGE_STORAGE_KEY = 'agon_language';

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
  }
};
