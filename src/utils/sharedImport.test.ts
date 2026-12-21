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

    // Re-importing the exact same CSV reports duplicate/already registered
    const dup = processSharedImportPayload(pending!);
    expect(dup.ok).toBe(true);
    expect(dup.message).toContain('já estavam registradas');
  });

  it('handles empty CSV, invalid CSV, valid/invalid JSON, and Cache API shared payloads', async () => {
    const emptyHevy = processSharedImportPayload({
      name: 'empty.csv',
      content: 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n',
    });
    expect(emptyHevy.ok).toBe(true);
    expect(emptyHevy.title).toBe('Planilha sem treinos');

    const badCsv = processSharedImportPayload({ name: 'bad.csv', content: 'foo,bar\n1,2' });
    expect(badCsv.ok).toBe(false);
    expect(badCsv.title).toBe('Planilha inválida');

    const backupJson = AgonStorageService.exportDataJSON();
    const okJson = processSharedImportPayload({ name: 'backup.json', content: backupJson });
    expect(okJson.ok).toBe(true);
    expect(okJson.title).toBe('Dados restaurados');

    const badJson = processSharedImportPayload({ name: 'backup.json', content: '{invalid' });
    expect(badJson.ok).toBe(false);
    expect(badJson.title).toBe('Arquivo inválido');

    const deleteMock = vi.fn().mockResolvedValue(true);
    const matchMock = vi.fn().mockResolvedValue({
      json: async () => ({ name: 'cached.csv', content: 'a,b' }),
    });
    Object.defineProperty(globalThis, 'caches', {
      value: { open: vi.fn().mockResolvedValue({ match: matchMock, delete: deleteMock }) },
      configurable: true,
    });
    const fromCache = await consumePendingSharedImport();
    expect(fromCache).toEqual({ name: 'cached.csv', content: 'a,b' });
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });
});
