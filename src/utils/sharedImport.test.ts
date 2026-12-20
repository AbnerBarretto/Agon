import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';
import { consumePendingSharedImport, processSharedImportPayload } from './sharedImport';

describe('sharedImport (Android & PWA Share Target)', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
    AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
  });

  it('consumes pending Android intent payload from window.__AGON_PENDING_IMPORT__', async () => {
    const win = window as unknown as { __AGON_PENDING_IMPORT__?: { name: string; content: string } };
    win.__AGON_PENDING_IMPORT__ = {
      name: 'hevy.csv',
      content: 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"Hevy Share","20 Dec 2026, 09:00","20 Dec 2026, 09:40","","Bench Press (Barbell)",,,0,normal,75,8,,,'
    };

    const pending = await consumePendingSharedImport();
    expect(pending).not.toBeNull();
    expect(pending?.name).toBe('hevy.csv');

    // Consumed once
    expect(await consumePendingSharedImport()).toBeNull();

    const outcome = processSharedImportPayload(pending!);
    expect(outcome.ok).toBe(true);
    expect(outcome.title).toBe('Dados importados');
    expect(AgonStorageService.getWorkoutSessions().some((s) => s.dayName === 'Hevy Share')).toBe(true);
  });
});
