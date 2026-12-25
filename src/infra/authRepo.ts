import type { UserProfile } from '../types';
import { AgonIndexedDB } from '../services/indexedDb';
import { AgonCloudSync } from '../services/supabaseClient';
import { getISOWeekNumber } from '../services/dateUtils';

export const CURRENT_USER_STORAGE_KEY = 'agon_current_user';
export const USERS_STORAGE_KEY = 'agon_users_list';
export const CURRENT_PRIVACY_POLICY_VERSION = '2026-12';

type StoredUser = UserProfile & { passwordHash: string };

/**
 * Deterministic salted digest for synchronous offline credential storage.
 * Ensures plaintext passwords are never persisted in localStorage or IndexedDB.
 */
function hashPasswordSync(email: string, rawPassword: string): string {
  const input = `agon:v1:${email.trim().toLowerCase()}:${rawPassword}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `v1:${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Cryptographic SHA-256 salted digest via Web Crypto API for async auth flows.
 */
async function hashPasswordAsync(email: string, rawPassword: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const data = new TextEncoder().encode(`agon:sha256:v1:${email.trim().toLowerCase()}:${rawPassword}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:v1:${hex}`;
  }
  return hashPasswordSync(email, rawPassword);
}

function matchesPasswordSync(stored: string, email: string, rawPassword: string): boolean {
  return stored === hashPasswordSync(email, rawPassword) || stored === rawPassword;
}

async function matchesPasswordAsync(
  stored: string,
  email: string,
  rawPassword: string
): Promise<boolean> {
  if (stored.startsWith('sha256:v1:')) {
    return stored === (await hashPasswordAsync(email, rawPassword));
  }
  return matchesPasswordSync(stored, email, rawPassword);
}

function readStoredUsers(): StoredUser[] {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function upsertStoredUser(profile: UserProfile, hashedPassword: string): void {
  const users = readStoredUsers().filter(
    (u) => u.email.toLowerCase() !== profile.email.toLowerCase()
  );
  const record: StoredUser = { ...profile, passwordHash: hashedPassword };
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

  registerLocal(name: string, email: string, rawPassword: string): UserProfile {
    const users = readStoredUsers();
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const { week, year } = getISOWeekNumber(new Date());
    const nowIso = new Date().toISOString();
    const newUser: UserProfile = {
      id: 'usr_' + Date.now(),
      email: email.toLowerCase(),
      name,
      currentStreakDays: 0,
      highestStreakDays: 0,
      missesThisWeek: 0,
      currentWeekNumber: week,
      currentYear: year,
      createdAt: nowIso,
      privacyAcceptedAt: nowIso,
      privacyPolicyVersion: CURRENT_PRIVACY_POLICY_VERSION
    };

    upsertStoredUser(newUser, hashPasswordSync(newUser.email, rawPassword));
    this.setCurrentUser(newUser);
    return newUser;
  },

  async registerAsync(
    name: string,
    email: string,
    password: string,
    onCloudSignup?: () => void
  ): Promise<UserProfile> {
    const hashed = await hashPasswordAsync(email, password);
    if (AgonCloudSync.isConfigured()) {
      const authProfile = await AgonCloudSync.signUpAuth(name, email, password);
      if (authProfile) {
        const enriched: UserProfile = {
          ...authProfile,
          privacyAcceptedAt: authProfile.privacyAcceptedAt || new Date().toISOString(),
          privacyPolicyVersion: authProfile.privacyPolicyVersion || CURRENT_PRIVACY_POLICY_VERSION
        };
        upsertStoredUser(enriched, hashed);
        this.setCurrentUser(enriched);
        onCloudSignup?.();
        return enriched;
      }
    }
    const created = this.registerLocal(name, email, password);
    upsertStoredUser(created, hashed);
    return created;
  },

  loginLocal(email: string, rawPassword: string): UserProfile {
    const found = readStoredUsers().find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() &&
        matchesPasswordSync(u.passwordHash, email, rawPassword)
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
    rawPassword: string,
    onCloudLogin?: () => Promise<void>
  ): Promise<UserProfile> {
    const hashed = await hashPasswordAsync(email, rawPassword);
    if (AgonCloudSync.isConfigured()) {
      try {
        const authProfile = await AgonCloudSync.signInAuth(email, rawPassword);
        if (authProfile) {
          upsertStoredUser(authProfile, hashed);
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

    const users = readStoredUsers();
    for (const candidate of users) {
      if (
        candidate.email.toLowerCase() === email.toLowerCase() &&
        (await matchesPasswordAsync(candidate.passwordHash, email, rawPassword))
      ) {
        const { passwordHash: _, ...profile } = candidate;
        // Upgrade legacy stored hash to SHA-256 on successful login
        if (!candidate.passwordHash.startsWith('sha256:v1:')) {
          upsertStoredUser(profile, hashed);
        }
        this.setCurrentUser(profile);
        return profile;
      }
    }

    if (AgonCloudSync.isConfigured()) {
      const remoteProfile = await AgonCloudSync.fetchUserProfileByEmail(email, rawPassword);
      if (remoteProfile) {
        upsertStoredUser(remoteProfile, hashed);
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
