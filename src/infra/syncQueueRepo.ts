import type { ExerciseDefinition, Routine, WorkoutSession } from '../types';
import { AgonIndexedDB } from '../services/indexedDb';
import { AgonCloudSync } from '../services/supabaseClient';

export const PENDING_SYNC_QUEUE_KEY = 'agon_pending_sync_queue';

export type PendingSyncOperation =
  | { key: string; kind: 'routine'; userId: string; routine: Routine }
  | { key: string; kind: 'delete_routine'; routineId: string }
  | { key: string; kind: 'session'; session: WorkoutSession }
  | { key: string; kind: 'bodyweight'; userId: string; date: string; weightKg: number }
  | { key: string; kind: 'custom_exercise'; userId: string; exercise: ExerciseDefinition };

/**
 * Infrastructure repository for offline-first cloud sync operations.
 * Deduplicates pending mutations by `key` and replays them idempotently when online.
 */
export const SyncQueueRepo = {
  getAll(): PendingSyncOperation[] {
    const raw = localStorage.getItem(PENDING_SYNC_QUEUE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveAll(queue: PendingSyncOperation[]): void {
    localStorage.setItem(PENDING_SYNC_QUEUE_KEY, JSON.stringify(queue));
    void AgonIndexedDB.setMeta('pendingSyncQueue', queue);
  },

  clear(): void {
    localStorage.removeItem(PENDING_SYNC_QUEUE_KEY);
    void AgonIndexedDB.setMeta('pendingSyncQueue', []);
  },

  enqueue(op: PendingSyncOperation): void {
    const queue = this.getAll().filter((item) => item.key !== op.key);
    queue.push(op);
    this.saveAll(queue);
  },

  dispatchOrQueue(op: PendingSyncOperation, pushFn: () => Promise<boolean>): void {
    if (!AgonCloudSync.isConfigured()) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.enqueue(op);
      return;
    }
    void pushFn()
      .then((ok) => {
        if (!ok) this.enqueue(op);
      })
      .catch(() => {
        this.enqueue(op);
      });
  },

  async flush(): Promise<number> {
    if (!AgonCloudSync.isConfigured()) return 0;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;

    const queue = this.getAll();
    if (queue.length === 0) return 0;

    const remaining: PendingSyncOperation[] = [];
    let syncedCount = 0;

    for (const op of queue) {
      let ok = false;
      if (op.kind === 'routine') {
        ok = await AgonCloudSync.pushRoutine(op.userId, op.routine);
      } else if (op.kind === 'delete_routine') {
        ok = await AgonCloudSync.deleteRoutineRemote(op.routineId);
      } else if (op.kind === 'session') {
        ok = await AgonCloudSync.pushWorkoutSession(op.session);
      } else if (op.kind === 'bodyweight') {
        ok = await AgonCloudSync.pushBodyweight(op.userId, op.date, op.weightKg);
      } else if (op.kind === 'custom_exercise') {
        ok = await AgonCloudSync.pushCustomExercise(op.userId, op.exercise);
      }

      if (ok) {
        syncedCount += 1;
      } else {
        remaining.push(op);
      }
    }

    this.saveAll(remaining);
    return syncedCount;
  }
};
