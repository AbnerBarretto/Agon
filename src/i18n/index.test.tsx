import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider, useI18n, translate, getLocalizedCatalogName } from './index';
import { ptBR } from './locales/pt-BR';
import { enUS } from './locales/en-US';
import { esES } from './locales/es-ES';
import { AgonStorageService } from '../services/storage';
import { PRELOADED_EXERCISES } from '../data/exerciseCatalog';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string') return [prefix];
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    collectKeys(v, prefix ? `${prefix}.${k}` : k)
  );
}

function LanguageHarness() {
  const { lang, setLang, t, formatRelDate, getCatalogName } = useI18n();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="nav-today">{t('common.nav.today')}</span>
      <span data-testid="greeting">{t('workout.greeting', { name: 'Abner' })}</span>
      <span data-testid="rel-empty">{formatRelDate(undefined)}</span>
      <span data-testid="bench">{getCatalogName('supino-reto-barra', 'Supino Reto com Barra')}</span>
      <button onClick={() => setLang('en-US')}>Switch EN</button>
      <button onClick={() => setLang('pt-BR')}>Switch PT</button>
    </div>
  );
}

describe('i18n engine & locales (pt-BR / en-US)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('maintains 100% key parity between pt-BR, en-US, and es-ES across all domains and preloaded exercises', () => {
    const ptKeys = collectKeys(ptBR).sort();
    const enKeys = collectKeys(enUS).sort();
    const esKeys = collectKeys(esES).sort();
    expect(enKeys).toEqual(ptKeys);
    expect(esKeys).toEqual(ptKeys);

    for (const ex of PRELOADED_EXERCISES) {
      expect(enUS.exercises[ex.id]).toBeTruthy();
      expect(ptBR.exercises[ex.id]).toBeTruthy();
      expect(esES.exercises[ex.id]).toBeTruthy();
    }
  });

  it('interpolates parameters and translates catalog exercises cleanly', () => {
    expect(translate('pt-BR', 'workout.greeting', { name: 'Lucas' })).toBe('Olá, Lucas');
    expect(translate('en-US', 'workout.greeting', { name: 'Lucas' })).toBe('Hey, Lucas');
    expect(translate('es-ES', 'workout.greeting', { name: 'Lucas' })).toBe('Hola, Lucas');
    expect(getLocalizedCatalogName('en-US', 'supino-reto-barra', 'Supino Reto com Barra')).toBe(
      'Barbell Bench Press'
    );
    expect(getLocalizedCatalogName('es-ES', 'supino-reto-barra', 'Supino Reto com Barra')).toBe(
      'Press de Banca (Barra)'
    );
    expect(getLocalizedCatalogName('en-US', 'custom_123', 'My Custom Lift')).toBe('My Custom Lift');
  });

  it('persists language selection in AgonStorageService and updates UI reactively', () => {
    render(
      <I18nProvider>
        <LanguageHarness />
      </I18nProvider>
    );

    expect(screen.getByTestId('nav-today')).toHaveTextContent('Hoje');
    expect(screen.getByTestId('greeting')).toHaveTextContent('Olá, Abner');
    expect(screen.getByTestId('rel-empty')).toHaveTextContent('Ainda não realizado');
    expect(screen.getByTestId('bench')).toHaveTextContent('Supino Reto com Barra');

    fireEvent.click(screen.getByText('Switch EN'));

    expect(screen.getByTestId('lang')).toHaveTextContent('en-US');
    expect(screen.getByTestId('nav-today')).toHaveTextContent('Today');
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hey, Abner');
    expect(screen.getByTestId('rel-empty')).toHaveTextContent('Not logged yet');
    expect(screen.getByTestId('bench')).toHaveTextContent('Barbell Bench Press');
    expect(AgonStorageService.getLanguage()).toBe('en-US');
    expect(document.documentElement.lang).toBe('en-US');
  });

  it('auto-detects en-US from navigator.language when no preference is saved', () => {
    Object.defineProperty(navigator, 'language', {
      value: 'en-US',
      configurable: true
    });
    expect(AgonStorageService.getLanguage()).toBe('en-US');
  });
});
