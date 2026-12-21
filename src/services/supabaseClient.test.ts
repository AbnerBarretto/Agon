import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveSupabaseConfig, getSupabaseConfig, AgonCloudSync } from './supabaseClient';

const mockUpsert = vi.fn().mockResolvedValue({ error: null });
const mockDeleteEq = vi.fn().mockResolvedValue({ error: null });
const mockSelectEq = vi.fn().mockResolvedValue({ data: [], error: null });
const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });
const mockMaybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });

const mockSignUp = vi.fn().mockResolvedValue({
  data: {
    user: {
      id: 'uuid-123',
      email: 'abner@agon.app',
      created_at: '2026-12-01T00:00:00Z',
      user_metadata: { name: 'Abner' }
    }
  },
  error: null
});

const mockSignIn = vi.fn().mockResolvedValue({
  data: {
    user: {
      id: 'uuid-123',
      email: 'abner@agon.app',
      created_at: '2026-12-01T00:00:00Z',
      user_metadata: { name: 'Abner' }
    }
  },
  error: null
});

const mockSignOut = vi.fn().mockResolvedValue({ error: null });

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignIn,
      signOut: mockSignOut
    },
    from: vi.fn(() => ({
      upsert: mockUpsert,
      delete: () => ({ eq: mockDeleteEq }),
      select: () => ({
        eq: (col: string) => ({
          maybeSingle: mockMaybeSingle,
          order: mockOrder,
          then: (resolve: (val: unknown) => void) => resolve({ data: [], error: null }),
          col
        })
      })
    }))
  }))
}));

describe('AgonCloudSync & Supabase config', () => {
  beforeEach(() => {
    saveSupabaseConfig({ url: 'https://test-proj.supabase.co', anonKey: 'test-anon-key' });
    vi.clearAllMocks();
  });

  it('saves and clears runtime Supabase config', () => {
    const cfg = getSupabaseConfig();
    expect(cfg?.url).toBeTruthy();

    saveSupabaseConfig(null);
    expect(localStorage.getItem('agon_supabase_config')).toBeNull();
  });

  it('signs up, signs in, and signs out via Supabase Auth', async () => {
    const created = await AgonCloudSync.signUpAuth('Abner', 'Abner@Agon.app', '123456');
    expect(created?.id).toBe('uuid-123');
    expect(mockSignUp).toHaveBeenCalledTimes(1);
    expect(mockUpsert).toHaveBeenCalled();

    const signedIn = await AgonCloudSync.signInAuth('abner@agon.app', '123456');
    expect(signedIn?.id).toBe('uuid-123');
    expect(mockSignIn).toHaveBeenCalledTimes(1);

    await AgonCloudSync.signOutAuth();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('pushes routines, sessions, bodyweight, and custom exercises', async () => {
    await AgonCloudSync.pushRoutine('u1', {
      id: 'r1',
      name: 'ABC',
      days: [],
      isActive: true,
      createdAt: '2026-01-01'
    });
    await AgonCloudSync.deleteRoutineRemote('r1');
    await AgonCloudSync.pushWorkoutSession({
      id: 's1',
      userId: 'u1',
      dayName: 'Peito',
      date: '2026-12-01',
      startTime: '2026-12-01T10:00:00Z',
      endTime: '2026-12-01T10:45:00Z',
      durationSeconds: 2700,
      exercises: [],
      cardios: [],
      totalVolumeKg: 1000
    });
    await AgonCloudSync.pushBodyweight('u1', '2026-12-01', 79);
    await AgonCloudSync.pushCustomExercise('u1', {
      id: 'ex1',
      name: 'Rosca Direta',
      primaryMuscles: ['biceps'],
      category: 'bracos',
      defaultSets: 3,
      defaultReps: 12
    });

    expect(mockUpsert).toHaveBeenCalledTimes(4);
    expect(mockDeleteEq).toHaveBeenCalledWith('id', 'r1');
  });

  it('pulls all user data from Supabase', async () => {
    const res = await AgonCloudSync.pullAllUserData('u1');
    expect(res).not.toBeNull();
    expect(Array.isArray(res?.routines)).toBe(true);
    expect(Array.isArray(res?.sessions)).toBe(true);
    expect(Array.isArray(res?.bodyweightLogs)).toBe(true);
    expect(mockSelectEq).toBeDefined();
  });

  it('handles fetchUserProfileByEmail, deleteAccount, and Supabase error paths cleanly', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        id: 'u-remote',
        email: 'rem@agon.app',
        name: 'Remote',
        password_hash: 'secret',
        current_streak_days: 2,
        highest_streak_days: 5,
        misses_this_week: 0,
        current_week_number: 51,
        current_year: 2026,
        created_at: '2026-12-01T00:00:00Z',
      },
      error: null,
    });
    const fetched = await AgonCloudSync.fetchUserProfileByEmail('rem@agon.app', 'secret');
    expect(fetched?.id).toBe('u-remote');

    // Wrong password throws credential error
    mockMaybeSingle.mockResolvedValueOnce({
      data: { id: 'u-remote', email: 'rem@agon.app', password_hash: 'other' },
      error: null,
    });
    await expect(AgonCloudSync.fetchUserProfileByEmail('rem@agon.app', 'secret')).rejects.toThrow(
      /incorretos/i
    );

    // deleteAccount succeeds
    const deleted = await AgonCloudSync.deleteAccount('u-remote');
    expect(deleted).toBe(true);

    // signInAuth error paths
    mockSignIn.mockResolvedValueOnce({ data: { user: null }, error: { message: 'Invalid login credentials' } });
    await expect(AgonCloudSync.signInAuth('a@b.com', 'bad')).rejects.toThrow(/incorretos/i);

    mockSignIn.mockResolvedValueOnce({ data: { user: null }, error: { message: 'Email not confirmed' } });
    await expect(AgonCloudSync.signInAuth('a@b.com', 'bad')).rejects.toThrow(/Confirme seu e-mail/i);

    // pushUserProfile error returns false
    mockUpsert.mockResolvedValueOnce({ error: { message: 'db down' } });
    const ok = await AgonCloudSync.pushUserProfile({
      id: 'u1',
      email: 'a@b.com',
      name: 'A',
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: 1,
      currentYear: 2026,
      createdAt: '2026-01-01',
    });
    expect(ok).toBe(false);
  });
});
