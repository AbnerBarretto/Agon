import type { CardioDefinition, ExerciseDefinition, Routine } from '../types';
import {
  PRELOADED_CARDIOS,
  PRELOADED_EXERCISES,
  PRELOADED_ROUTINE_TEMPLATES
} from '../data/exerciseCatalog';
import { AgonIndexedDB } from '../services/indexedDb';
import { AgonCloudSync } from '../services/supabaseClient';
import { SyncQueueRepo } from './syncQueueRepo';

export const ROUTINES_STORAGE_KEY = 'agon_routines';
export const CUSTOM_EXERCISES_STORAGE_KEY = 'agon_custom_exercises';
export const CUSTOM_CARDIOS_STORAGE_KEY = 'agon_custom_cardios';

/**
 * Infrastructure repository for training routines and custom exercise/cardio catalogs.
 * Persists synchronously to localStorage, durably to IndexedDB, and dispatches cloud sync.
 */
export const RoutinesRepo = {
  seedDefaultsIfEmpty(): void {
    if (!localStorage.getItem(ROUTINES_STORAGE_KEY)) {
      localStorage.setItem(ROUTINES_STORAGE_KEY, JSON.stringify(PRELOADED_ROUTINE_TEMPLATES));
      void AgonIndexedDB.putAll('routines', PRELOADED_ROUTINE_TEMPLATES);
    }
  },

  getRoutines(): Routine[] {
    const raw = localStorage.getItem(ROUTINES_STORAGE_KEY);
    if (!raw) {
      this.seedDefaultsIfEmpty();
      return PRELOADED_ROUTINE_TEMPLATES;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return PRELOADED_ROUTINE_TEMPLATES;
    }
  },

  saveAllRoutines(routines: Routine[]): void {
    localStorage.setItem(ROUTINES_STORAGE_KEY, JSON.stringify(routines));
    void AgonIndexedDB.putAll('routines', routines);
  },

  saveRoutine(routine: Routine, userId?: string): Routine[] {
    const routines = this.getRoutines();
    const index = routines.findIndex((r) => r.id === routine.id);
    if (index >= 0) {
      routines[index] = routine;
    } else {
      routines.push(routine);
    }
    this.saveAllRoutines(routines);

    if (userId) {
      SyncQueueRepo.dispatchOrQueue(
        { key: `routine:${routine.id}`, kind: 'routine', userId, routine },
        () => AgonCloudSync.pushRoutine(userId, routine)
      );
    }
    return routines;
  },

  setActiveRoutine(routineId: string, userId?: string): void {
    const routines = this.getRoutines().map((r) => ({
      ...r,
      isActive: r.id === routineId
    }));
    this.saveAllRoutines(routines);

    if (userId) {
      for (const r of routines) {
        void AgonCloudSync.pushRoutine(userId, r);
      }
    }
  },

  getActiveRoutine(): Routine | undefined {
    const routines = this.getRoutines();
    return routines.find((r) => r.isActive) || routines[0];
  },

  deleteRoutine(routineId: string): Routine[] {
    const routines = this.getRoutines().filter((r) => r.id !== routineId);
    if (routines.length > 0 && !routines.some((r) => r.isActive)) {
      routines[0].isActive = true;
    }
    this.saveAllRoutines(routines);
    SyncQueueRepo.dispatchOrQueue(
      { key: `delete_routine:${routineId}`, kind: 'delete_routine', routineId },
      () => AgonCloudSync.deleteRoutineRemote(routineId)
    );
    return routines;
  },

  getCustomExercises(): ExerciseDefinition[] {
    const raw = localStorage.getItem(CUSTOM_EXERCISES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  saveCustomExercises(exercises: ExerciseDefinition[]): void {
    localStorage.setItem(CUSTOM_EXERCISES_STORAGE_KEY, JSON.stringify(exercises));
    void AgonIndexedDB.putAll('custom_exercises', exercises);
  },

  getAllExercises(): ExerciseDefinition[] {
    return [...PRELOADED_EXERCISES, ...this.getCustomExercises()];
  },

  addCustomExercise(
    exercise: Omit<ExerciseDefinition, 'id' | 'isCustom'>,
    userId?: string
  ): ExerciseDefinition {
    const custom = this.getCustomExercises();
    const newEx: ExerciseDefinition = {
      ...exercise,
      id: 'custom_ex_' + Date.now(),
      isCustom: true
    };
    custom.push(newEx);
    localStorage.setItem(CUSTOM_EXERCISES_STORAGE_KEY, JSON.stringify(custom));
    void AgonIndexedDB.put('custom_exercises', newEx);

    if (userId) {
      SyncQueueRepo.dispatchOrQueue(
        { key: `custom_exercise:${newEx.id}`, kind: 'custom_exercise', userId, exercise: newEx },
        () => AgonCloudSync.pushCustomExercise(userId, newEx)
      );
    }
    return newEx;
  },

  getAllCardios(): CardioDefinition[] {
    const raw = localStorage.getItem(CUSTOM_CARDIOS_STORAGE_KEY);
    const custom: CardioDefinition[] = raw ? JSON.parse(raw) : [];
    return [...PRELOADED_CARDIOS, ...custom];
  },

  addCustomCardio(cardio: Omit<CardioDefinition, 'id' | 'isCustom'>): CardioDefinition {
    const raw = localStorage.getItem(CUSTOM_CARDIOS_STORAGE_KEY);
    const custom: CardioDefinition[] = raw ? JSON.parse(raw) : [];
    const newCardio: CardioDefinition = {
      ...cardio,
      id: 'custom_cardio_' + Date.now(),
      isCustom: true
    };
    custom.push(newCardio);
    localStorage.setItem(CUSTOM_CARDIOS_STORAGE_KEY, JSON.stringify(custom));
    void AgonIndexedDB.put('custom_cardios', newCardio);
    return newCardio;
  }
};
