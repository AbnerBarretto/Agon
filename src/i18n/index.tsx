import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AgonStorageService, formatRelativeDate } from '../services/storage';
import { ptBR, type TranslationSchema } from './locales/pt-BR';
import { enUS } from './locales/en-US';
import { esES } from './locales/es-ES';
import type { SupportedLanguage, TranslationParams } from './types';

export type { SupportedLanguage, TranslationParams } from './types';

const LOCALES: Record<SupportedLanguage, TranslationSchema> = {
  'pt-BR': ptBR,
  'en-US': enUS,
  'es-ES': esES
};

type LeafKeys<T, Prefix extends string = ''> = T extends string
  ? Prefix
  : T extends Record<string, unknown>
    ? {
        [K in keyof T & string]: LeafKeys<
          T[K],
          Prefix extends '' ? K : `${Prefix}.${K}`
        >;
      }[keyof T & string]
    : never;

export type TranslationKey =
  | LeafKeys<Omit<TranslationSchema, 'exercises'>>
  | `exercises.${string}`;

function resolvePath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(
  lang: SupportedLanguage,
  key: string,
  params?: TranslationParams
): string {
  const dict = LOCALES[lang] ?? LOCALES['pt-BR'];
  let template = resolvePath(dict, key) ?? resolvePath(LOCALES['pt-BR'], key) ?? key;

  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      template = template.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
    }
  }

  return template;
}

export function getLocalizedCatalogName(
  lang: SupportedLanguage,
  id: string | undefined,
  fallbackName: string
): string {
  if (!id) return fallbackName;
  const localized = LOCALES[lang]?.exercises[id];
  return localized || fallbackName;
}

interface I18nContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  formatRelDate: (dateStr?: string) => string;
  formatNumber: (value: number) => string;
  getCatalogName: (id: string | undefined, fallbackName: string) => string;
}

const defaultContext: I18nContextValue = {
  lang: 'pt-BR',
  setLang: (next) => AgonStorageService.setLanguage(next),
  t: (key, params) => translate(AgonStorageService.getLanguage(), key, params),
  formatRelDate: (dateStr) => formatRelativeDate(dateStr, AgonStorageService.getLanguage()),
  formatNumber: (value) => value.toLocaleString(AgonStorageService.getLanguage()),
  getCatalogName: (id, fallback) =>
    getLocalizedCatalogName(AgonStorageService.getLanguage(), id, fallback)
};

const I18nContext = createContext<I18nContextValue>(defaultContext);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<SupportedLanguage>(() => AgonStorageService.getLanguage());

  useEffect(() => {
    AgonStorageService.applySavedLanguage();
  }, [lang]);

  const setLang = useCallback((next: SupportedLanguage) => {
    AgonStorageService.setLanguage(next);
    setLangState(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: (key, params) => translate(lang, key, params),
      formatRelDate: (dateStr) => formatRelativeDate(dateStr, lang),
      formatNumber: (n) => n.toLocaleString(lang),
      getCatalogName: (id, fallback) => getLocalizedCatalogName(lang, id, fallback)
    }),
    [lang, setLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
