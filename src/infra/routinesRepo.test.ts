import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgonCloudSync } from '../services/supabaseClient';
import { RoutinesRepo } from './routinesRepo';

describe('RoutinesRepo (infra)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
  });

  it('seeds defaults, saves/activates routines, and preserves an active fallback on delete', () => {
    const defaults = RoutinesRepo.getRoutines();
    expect(defaults.length).toBeGreaterThan(0);

    const custom = {
      id: 'routine_custom_1',
      name: 'Upper / Lower',
      days: [],
      isActive: false,
      createdAt: '2026-12-20T00:00:00.000Z'
    };

    RoutinesRepo.saveRoutine(custom);
    RoutinesRepo.setActiveRoutine(custom.id);
    expect(RoutinesRepo.getActiveRoutine()?.id).toBe(custom.id);

    const afterDelete = RoutinesRepo.deleteRoutine(custom.id);
    expect(afterDelete.some((r) => r.id === custom.id)).toBe(false);
    expect(afterDelete.some((r) => r.isActive)).toBe(true);
  });

  it('registers custom exercises and custom cardios alongside preloaded catalogs', () => {
    const ex = RoutinesRepo.addCustomExercise({
      name: 'Seal Row',
      category: 'costas',
      primaryMuscles: ['lats'],
      defaultSets: 4,
      defaultReps: 10
    });
    expect(RoutinesRepo.getCustomExercises()).toHaveLength(1);
    expect(RoutinesRepo.getAllExercises().some((e) => e.id === ex.id)).toBe(true);

    const cardio = RoutinesRepo.addCustomCardio({
      name: 'Assault Bike',
      type: 'bicicleta',
      defaultDurationMinutes: 15,
      defaultIntensity: 'intenso'
    });
    expect(RoutinesRepo.getAllCardios().some((c) => c.id === cardio.id)).toBe(true);
  });
});
