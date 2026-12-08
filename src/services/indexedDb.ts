import type {
  UserProfile,
  Routine,
  WorkoutSession,
  ExerciseDefinition,
  CardioDefinition
} from '../types';

const DB_NAME = 'AgonDatabase';
const DB_VERSION = 1;

export class AgonIndexedDB {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  static open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível neste ambiente.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('routines')) {
          db.createObjectStore('routines', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sessions')) {
          db.createObjectStore('sessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('bodyweight')) {
          db.createObjectStore('bodyweight', { keyPath: 'date' });
        }
        if (!db.objectStoreNames.contains('custom_exercises')) {
          db.createObjectStore('custom_exercises', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('custom_cardios')) {
          db.createObjectStore('custom_cardios', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  static async getAll<T>(storeName: string): Promise<T[]> {
    try {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result as T[]);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  static async put<T>(storeName: string, value: T): Promise<void> {
    try {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.put(value);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // fallback
    }
  }

  static async putAll<T>(storeName: string, items: T[]): Promise<void> {
    try {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.clear();
        for (const item of items) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // fallback
    }
  }

  static async delete(storeName: string, key: string): Promise<void> {
    try {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // fallback
    }
  }

  static async getMeta<T>(key: string): Promise<T | null> {
    try {
      const db = await this.open();
      return new Promise((resolve) => {
        const tx = db.transaction('meta', 'readonly');
        const store = tx.objectStore('meta');
        const req = store.get(key);
        req.onsuccess = () => {
          resolve(req.result ? (req.result.value as T) : null);
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  static async setMeta<T>(key: string, value: T): Promise<void> {
    await this.put('meta', { key, value });
  }

  static async syncSnapshot(snapshot: {
    users?: Array<UserProfile & { passwordHash: string }>;
    currentUser?: UserProfile | null;
    routines?: Routine[];
    sessions?: WorkoutSession[];
    bodyweight?: { date: string; weightKg: number }[];
    customExercises?: ExerciseDefinition[];
    customCardios?: CardioDefinition[];
  }): Promise<void> {
    if (snapshot.users) await this.putAll('users', snapshot.users);
    if (snapshot.currentUser !== undefined) await this.setMeta('currentUser', snapshot.currentUser);
    if (snapshot.routines) await this.putAll('routines', snapshot.routines);
    if (snapshot.sessions) await this.putAll('sessions', snapshot.sessions);
    if (snapshot.bodyweight) await this.putAll('bodyweight', snapshot.bodyweight);
    if (snapshot.customExercises) await this.putAll('custom_exercises', snapshot.customExercises);
    if (snapshot.customCardios) await this.putAll('custom_cardios', snapshot.customCardios);
  }
}

