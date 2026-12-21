import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgonCloudSync } from '../services/supabaseClient';
import { SyncQueueRepo, type PendingSyncOperation } from './syncQueueRepo';

describe('SyncQueueRepo (infra)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deduplicates queued operations by key keeping the latest payload', () => {
    const first: PendingSyncOperation = {
      key: 'bw:u1:2026-12-20',
      kind: 'bodyweight',
      userId: 'u1',
      date: '2026-12-20',
      weightKg: 80
    };
    const updated: PendingSyncOperation = {
      ...first,
      weightKg: 81.2
    };

    SyncQueueRepo.enqueue(first);
    SyncQueueRepo.enqueue(updated);

    const queue = SyncQueueRepo.getAll();
    expect(queue).toHaveLength(1);
    expect(queue[0].kind === 'bodyweight' && queue[0].weightKg).toBe(81.2);
  });

  it('queues failed push calls via dispatchOrQueue and replays them on flush()', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(true);
    const pushBw = vi
      .spyOn(AgonCloudSync, 'pushBodyweight')
      .mockResolvedValueOnce(true);
    const deleteRoutine = vi
      .spyOn(AgonCloudSync, 'deleteRoutineRemote')
      .mockResolvedValueOnce(false);

    const bwOp: PendingSyncOperation = {
      key: 'bw:u1:2026-12-20',
      kind: 'bodyweight',
      userId: 'u1',
      date: '2026-12-20',
      weightKg: 79.5
    };
    const delOp: PendingSyncOperation = {
      key: 'del:r1',
      kind: 'delete_routine',
      routineId: 'r1'
    };

    SyncQueueRepo.dispatchOrQueue(bwOp, () => Promise.resolve(false));
    SyncQueueRepo.dispatchOrQueue(delOp, () => Promise.reject(new Error('offline')));

    await Promise.resolve();
    await Promise.resolve();
    expect(SyncQueueRepo.getAll()).toHaveLength(2);

    const synced = await SyncQueueRepo.flush();
    expect(synced).toBe(1);
    expect(pushBw).toHaveBeenCalledWith('u1', '2026-12-20', 79.5);
    expect(deleteRoutine).toHaveBeenCalledWith('r1');
    expect(SyncQueueRepo.getAll()).toEqual([delOp]);
  });

  it('handles malformed localStorage JSON gracefully and clears cleanly', () => {
    localStorage.setItem('agon_pending_sync_queue', '{corrupted');
    expect(SyncQueueRepo.getAll()).toEqual([]);

    SyncQueueRepo.enqueue({ key: 'del:r2', kind: 'delete_routine', routineId: 'r2' });
    SyncQueueRepo.clear();
    expect(SyncQueueRepo.getAll()).toEqual([]);
  });
});
