import {
  SEED_ACKNOWLEDGEMENTS,
  SEED_ASSIGNMENTS,
  SEED_COURSES,
  SEED_GROUPS,
  SEED_SUBMISSIONS,
  SEED_USERS,
  STORAGE_KEYS,
} from '../data/seedData';
import type { User } from '../types';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

interface TokenPayload {
  userId: string;
  exp: number;
}

export function delay(ms = 350): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function readCollection<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Failed to read data for "${key}" from local storage.`);
  }
}

export function writeCollection<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error(`Failed to save data for "${key}" to local storage.`);
  }
}

export function createToken(userId: string): string {
  const payload: TokenPayload = {
    userId,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  return window.btoa(JSON.stringify(payload));
}

export function getStoredToken(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw) as string;
  } catch {
    return null;
  }
}

export function validateToken(token?: string | null): User {
  const resolved = token ?? getStoredToken();
  if (!resolved) {
    throw new Error('Authentication required. Please sign in.');
  }

  let parsed: TokenPayload;
  try {
    parsed = JSON.parse(window.atob(resolved)) as TokenPayload;
  } catch {
    throw new Error('Invalid session token. Please sign in again.');
  }

  if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
    throw new Error('Session expired. Please sign in again.');
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
  const user = users.find((u) => u.id === parsed.userId);
  if (!user) {
    throw new Error('Session user not found. Please sign in again.');
  }

  return user;
}

export async function resetDemoData(): Promise<void> {
  await delay(350);
  writeCollection(STORAGE_KEYS.users, SEED_USERS);
  writeCollection(STORAGE_KEYS.courses, SEED_COURSES);
  writeCollection(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  writeCollection(STORAGE_KEYS.groups, SEED_GROUPS);
  writeCollection(STORAGE_KEYS.acknowledgements, SEED_ACKNOWLEDGEMENTS);
  writeCollection(STORAGE_KEYS.submissions, SEED_SUBMISSIONS);
}
