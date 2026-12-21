import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthRepo, CURRENT_USER_STORAGE_KEY, USERS_STORAGE_KEY } from './authRepo';
import { AgonCloudSync } from '../services/supabaseClient';
import { AgonIndexedDB } from '../services/indexedDb';
import type { UserProfile } from '../types';

const mockProfile: UserProfile = {
  id: 'usr_cloud_1',
  email: 'cloud@agon.app',
  name: 'Cloud User',
  currentStreakDays: 3,
  highestStreakDays: 5,
  missesThisWeek: 0,
  currentWeekNumber: 51,
  currentYear: 2026,
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('AuthRepo', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    vi.spyOn(AgonCloudSync, 'pushUserProfile').mockResolvedValue(true);
    vi.spyOn(AgonCloudSync, 'signOutAuth').mockResolvedValue();
    vi.spyOn(AgonIndexedDB, 'put').mockResolvedValue();
    vi.spyOn(AgonIndexedDB, 'setMeta').mockResolvedValue();
  });

  it('returns null when no user exists or stored JSON is corrupted', () => {
    expect(AuthRepo.getCurrentUser()).toBeNull();
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, '{bad-json');
    expect(AuthRepo.getCurrentUser()).toBeNull();
  });

  it('registers locally, prevents duplicate emails, logs in, and logs out', () => {
    const user = AuthRepo.registerLocal('Abner', 'Abner@Agon.App', 'secret');
    expect(user.email).toBe('abner@agon.app');
    expect(AuthRepo.getCurrentUser()?.id).toBe(user.id);

    // Plaintext password must NEVER be stored in localStorage
    const storedRaw = localStorage.getItem(USERS_STORAGE_KEY) || '';
    expect(storedRaw).not.toContain('"secret"');
    expect(storedRaw).toContain('v1:');

    expect(() => AuthRepo.registerLocal('Dup', 'abner@agon.app', 'secret')).toThrow(
      'Já existe uma conta cadastrada com este e-mail.'
    );

    AuthRepo.logout();
    expect(AuthRepo.getCurrentUser()).toBeNull();

    const logged = AuthRepo.loginLocal('abner@agon.app', 'secret');
    expect(logged.email).toBe('abner@agon.app');

    expect(() => AuthRepo.loginLocal('abner@agon.app', 'wrong')).toThrow(
      'E-mail ou senha incorretos.'
    );
  });

  it('uses cloud signUp in registerAsync when configured and falls back locally otherwise', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(true);
    vi.spyOn(AgonCloudSync, 'signUpAuth').mockResolvedValueOnce(mockProfile);
    const onCloudSignup = vi.fn();

    const created = await AuthRepo.registerAsync('Cloud User', 'cloud@agon.app', 'pass', onCloudSignup);
    expect(created.id).toBe('usr_cloud_1');
    expect(onCloudSignup).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(USERS_STORAGE_KEY)).toContain('sha256:v1:');
    expect(localStorage.getItem(USERS_STORAGE_KEY)).not.toContain('"pass"');

    vi.spyOn(AgonCloudSync, 'signUpAuth').mockResolvedValueOnce(null);
    const fallback = await AuthRepo.registerAsync('Local', 'local@agon.app', 'pass');
    expect(fallback.email).toBe('local@agon.app');
  });

  it('handles loginAsync cloud success, auth error rethrow, local fallback, remote profile fallback, and missing account', async () => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(true);
    vi.spyOn(AgonCloudSync, 'signInAuth').mockResolvedValueOnce(mockProfile);
    const onCloudLogin = vi.fn().mockResolvedValue(undefined);

    const cloudUser = await AuthRepo.loginAsync('cloud@agon.app', 'pass', onCloudLogin);
    expect(cloudUser.id).toBe('usr_cloud_1');
    expect(onCloudLogin).toHaveBeenCalledTimes(1);

    // Explicit credential error must rethrow
    vi.spyOn(AgonCloudSync, 'signInAuth').mockRejectedValueOnce(new Error('E-mail ou senha incorretos.'));
    await expect(AuthRepo.loginAsync('cloud@agon.app', 'bad')).rejects.toThrow('incorretos');

    // Network error falls back to local stored user
    vi.spyOn(AgonCloudSync, 'signInAuth').mockRejectedValueOnce(new Error('network timeout'));
    const localHit = await AuthRepo.loginAsync('cloud@agon.app', 'pass');
    expect(localHit.email).toBe('cloud@agon.app');

    // Remote profile lookup fallback when not in local storage
    vi.spyOn(AgonCloudSync, 'signInAuth').mockResolvedValueOnce(null);
    vi.spyOn(AgonCloudSync, 'fetchUserProfileByEmail').mockResolvedValueOnce({
      ...mockProfile,
      id: 'usr_remote_2',
      email: 'remote@agon.app',
    });
    const remoteUser = await AuthRepo.loginAsync('remote@agon.app', 'pass', onCloudLogin);
    expect(remoteUser.id).toBe('usr_remote_2');

    // Unknown account throws
    vi.spyOn(AgonCloudSync, 'signInAuth').mockResolvedValueOnce(null);
    vi.spyOn(AgonCloudSync, 'fetchUserProfileByEmail').mockResolvedValueOnce(null);
    await expect(AuthRepo.loginAsync('missing@agon.app', 'pass')).rejects.toThrow('Conta não encontrada');
  });
});
