import { describe, it, expect } from 'vitest';
import {
  resolveAppRoute,
  resolveAppTab,
  getTabPath,
  getRoutePath
} from './routing';

describe('routing utilities (routes & tabs)', () => {
  it('resolves top-level routes accurately across web, standalone PWA, and native', () => {
    expect(resolveAppRoute('/', '')).toBe('landing');
    expect(resolveAppRoute('/app', '')).toBe('app');
    expect(resolveAppRoute('/app/rotinas', '')).toBe('app');
    expect(resolveAppRoute('/app/corpo', '')).toBe('app');
    expect(resolveAppRoute('/app/evolucao', '')).toBe('app');
    expect(resolveAppRoute('/download', '')).toBe('download');
    expect(resolveAppRoute('/install', '')).toBe('download');
    expect(resolveAppRoute('/', '?install=1')).toBe('download');
    expect(resolveAppRoute('/privacidade', '')).toBe('privacy');
    expect(resolveAppRoute('/privacy', '')).toBe('privacy');
    expect(resolveAppRoute('/termos', '')).toBe('terms');
    expect(resolveAppRoute('/terms', '')).toBe('terms');
    expect(resolveAppRoute('/excluir-conta', '')).toBe('delete-account');
    expect(resolveAppRoute('/delete-account', '')).toBe('delete-account');

    expect(resolveAppRoute('/', '', { isNative: true })).toBe('app');
    expect(resolveAppRoute('/', '', { isStandalone: true })).toBe('app');
    expect(resolveAppRoute('/app/rotinas', '', { isNative: true })).toBe('app');
  });

  it('resolves internal app tabs from URL pathnames', () => {
    expect(resolveAppTab('/')).toBe('treino');
    expect(resolveAppTab('/app')).toBe('treino');
    expect(resolveAppTab('/app/')).toBe('treino');
    expect(resolveAppTab('/app/treino')).toBe('treino');
    expect(resolveAppTab('/app/hoje')).toBe('treino');

    expect(resolveAppTab('/app/rotinas')).toBe('rotinas');
    expect(resolveAppTab('/app/rotinas/')).toBe('rotinas');

    expect(resolveAppTab('/app/corpo')).toBe('mapa');
    expect(resolveAppTab('/app/mapa')).toBe('mapa');

    expect(resolveAppTab('/app/evolucao')).toBe('progresso');
    expect(resolveAppTab('/app/progresso')).toBe('progresso');

    expect(resolveAppTab('/app/desconhecido')).toBe('treino');
  });

  it('maps tabs and routes back to canonical paths', () => {
    expect(getTabPath('treino')).toBe('/app');
    expect(getTabPath('rotinas')).toBe('/app/rotinas');
    expect(getTabPath('mapa')).toBe('/app/corpo');
    expect(getTabPath('progresso')).toBe('/app/evolucao');

    expect(getRoutePath('landing')).toBe('/');
    expect(getRoutePath('download')).toBe('/download');
    expect(getRoutePath('privacy')).toBe('/privacidade');
    expect(getRoutePath('terms')).toBe('/termos');
    expect(getRoutePath('delete-account')).toBe('/excluir-conta');
    expect(getRoutePath('app', 'treino')).toBe('/app');
    expect(getRoutePath('app', 'rotinas')).toBe('/app/rotinas');
  });
});
