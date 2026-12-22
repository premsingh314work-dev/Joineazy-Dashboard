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
const SESSION_EXPIRED_MSG = 'Your session has expired. Please sign in again.';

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
    try {
      return JSON.parse(raw) as string;
    } catch {
      return raw;
    }
  } catch {
    return null;
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Ignore storage removal errors
  }
}

export function requireSession(): User {
  const token = getStoredToken();
  if (!token) {
    throw new Error(SESSION_EXPIRED_MSG);
  }

  let parsed: TokenPayload;
  try {
    parsed = JSON.parse(window.atob(token)) as TokenPayload;
  } catch {
    throw new Error(SESSION_EXPIRED_MSG);
  }

  if (!parsed.userId || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
    clearStoredToken();
    throw new Error(SESSION_EXPIRED_MSG);
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
  const user = users.find((u) => u.id === parsed.userId);
  if (!user) {
    clearStoredToken();
    throw new Error(SESSION_EXPIRED_MSG);
  }

  return user;
}

export async function resetDemoData(): Promise<void> {
  await delay(350);
  const currentUser = requireSession();
  const isSeededUser = SEED_USERS.some((u) => u.id === currentUser.id);
  const nextUsers = isSeededUser ? SEED_USERS : [...SEED_USERS, currentUser];

  writeCollection(STORAGE_KEYS.users, nextUsers);
  writeCollection(STORAGE_KEYS.courses, SEED_COURSES);
  writeCollection(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  writeCollection(STORAGE_KEYS.groups, SEED_GROUPS);
  writeCollection(STORAGE_KEYS.acknowledgements, SEED_ACKNOWLEDGEMENTS);
  writeCollection(STORAGE_KEYS.submissions, SEED_SUBMISSIONS);
}
