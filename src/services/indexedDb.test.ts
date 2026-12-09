import { describe, it, expect } from 'vitest';
import { AgonIndexedDB } from './indexedDb';

describe('AgonIndexedDB', () => {
  it('stores, reads, updates and deletes records across object stores', async () => {
    await AgonIndexedDB.put('routines', { id: 'r1', name: 'Push Pull Legs', days: [], createdAt: '2026-01-01' });
    const list = await AgonIndexedDB.getAll<{ id: string; name: string }>('routines');
    expect(list.some(r => r.id === 'r1' && r.name === 'Push Pull Legs')).toBe(true);

    await AgonIndexedDB.delete('routines', 'r1');
    const afterDelete = await AgonIndexedDB.getAll<{ id: string }>('routines');
    expect(afterDelete.some(r => r.id === 'r1')).toBe(false);
  });

  it('replaces all records with putAll and persists metadata', async () => {
    await AgonIndexedDB.putAll('bodyweight', [
      { date: '2026-10-01', weightKg: 80 },
      { date: '2026-10-02', weightKg: 79.5 }
    ]);

    const logs = await AgonIndexedDB.getAll<{ date: string; weightKg: number }>('bodyweight');
    expect(logs).toHaveLength(2);

    await AgonIndexedDB.setMeta('theme', 'dark');
    const theme = await AgonIndexedDB.getMeta<string>('theme');
    expect(theme).toBe('dark');

    const missing = await AgonIndexedDB.getMeta<string>('nonexistent_key');
    expect(missing).toBeNull();
  });

  it('syncs a full snapshot into multiple stores', async () => {
    await AgonIndexedDB.syncSnapshot({
      currentUser: {
        id: 'u1',
        email: 'a@b.com',
        name: 'Lucas',
        currentStreakDays: 2,
        highestStreakDays: 2,
        missesThisWeek: 0,
        currentWeekNumber: 1,
        currentYear: 2026,
        createdAt: '2026-01-01'
      },
      routines: [{ id: 'r_snap', name: 'ABC', days: [], createdAt: '2026-01-01' }],
      sessions: [],
      bodyweight: [{ date: '2026-12-01', weightKg: 78 }]
    });

    const user = await AgonIndexedDB.getMeta<{ name: string }>('currentUser');
    expect(user?.name).toBe('Lucas');
    const routines = await AgonIndexedDB.getAll<{ id: string }>('routines');
    expect(routines).toHaveLength(1);
    expect(routines[0].id).toBe('r_snap');
  });
});
