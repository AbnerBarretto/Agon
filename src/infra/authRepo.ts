import type { UserProfile } from '../types';
import { AgonIndexedDB } from '../services/indexedDb';
import { AgonCloudSync } from '../services/supabaseClient';
import { getISOWeekNumber } from '../services/dateUtils';

export const CURRENT_USER_STORAGE_KEY = 'agon_current_user';
export const USERS_STORAGE_KEY = 'agon_users_list';

type StoredUser = UserProfile & { passwordHash: string };

function readStoredUsers(): StoredUser[] {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function upsertStoredUser(profile: UserProfile, passwordHash: string): void {
  const users = readStoredUsers().filter(
    (u) => u.email.toLowerCase() !== profile.email.toLowerCase()
  );
  const record: StoredUser = { ...profile, passwordHash };
  users.push(record);
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  void AgonIndexedDB.put('users', record);
}

/**
 * Infrastructure repository for user profile persistence and offline/cloud authentication.
 */
export const AuthRepo = {
  getCurrentUser(): UserProfile | null {
    const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setCurrentUser(user: UserProfile): void {
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
    void AgonIndexedDB.setMeta('currentUser', user);
    void AgonCloudSync.pushUserProfile(user);
  },

  registerLocal(name: string, email: string, passwordHash: string): UserProfile {
    const users = readStoredUsers();
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const { week, year } = getISOWeekNumber(new Date());
    const newUser: UserProfile = {
      id: 'usr_' + Date.now(),
      email: email.toLowerCase(),
      name,
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: week,
      currentYear: year,
      createdAt: new Date().toISOString()
    };

    upsertStoredUser(newUser, passwordHash);
    void AgonCloudSync.pushUserProfile(newUser, passwordHash);
    this.setCurrentUser(newUser);
    return newUser;
  },

  async registerAsync(
    name: string,
    email: string,
    password: string,
    onCloudSignup?: () => void
  ): Promise<UserProfile> {
    if (AgonCloudSync.isConfigured()) {
      const authProfile = await AgonCloudSync.signUpAuth(name, email, password);
      if (authProfile) {
        upsertStoredUser(authProfile, password);
        this.setCurrentUser(authProfile);
        onCloudSignup?.();
        return authProfile;
      }
    }
    return this.registerLocal(name, email, password);
  },

  loginLocal(email: string, passwordHash: string): UserProfile {
    const found = readStoredUsers().find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === passwordHash
    );
    if (!found) {
      throw new Error('E-mail ou senha incorretos.');
    }
    const { passwordHash: _, ...profile } = found;
    this.setCurrentUser(profile);
    return profile;
  },

  async loginAsync(
    email: string,
    passwordHash: string,
    onCloudLogin?: () => Promise<void>
  ): Promise<UserProfile> {
    if (AgonCloudSync.isConfigured()) {
      try {
        const authProfile = await AgonCloudSync.signInAuth(email, passwordHash);
        if (authProfile) {
          upsertStoredUser(authProfile, passwordHash);
          this.setCurrentUser(authProfile);
          await onCloudLogin?.();
          return authProfile;
        }
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message.includes('incorretos') || err.message.includes('Confirme seu e-mail'))
        ) {
          throw err;
        }
      }
    }

    const found = readStoredUsers().find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === passwordHash
    );
    if (found) {
      const { passwordHash: _, ...profile } = found;
      this.setCurrentUser(profile);
      return profile;
    }

    if (AgonCloudSync.isConfigured()) {
      const remoteProfile = await AgonCloudSync.fetchUserProfileByEmail(email, passwordHash);
      if (remoteProfile) {
        upsertStoredUser(remoteProfile, passwordHash);
        this.setCurrentUser(remoteProfile);
        await onCloudLogin?.();
        return remoteProfile;
      }
    }

    throw new Error('Conta não encontrada. Se for seu primeiro acesso aqui, clique em "Criar conta".');
  },

  logout(): void {
    localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    void AgonIndexedDB.setMeta('currentUser', null);
    void AgonCloudSync.signOutAuth();
  }
};
