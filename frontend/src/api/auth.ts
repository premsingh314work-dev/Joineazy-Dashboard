import { SEED_USERS, STORAGE_KEYS } from '../data/seedData';
import type { Role, User } from '../types';
import { createToken, delay, readCollection, validateToken, writeCollection } from './db';

export interface AuthResponse {
  user: User;
  token: string;
}

export async function register(
  name: string,
  email: string,
  password: string,
  role: Role
): Promise<AuthResponse> {
  await delay(400);

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!trimmedName) {
    throw new Error('Name is required.');
  }
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const parts = trimmedName.split(/\s+/);
  const avatarInitials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

  const newUser: User = {
    id: `${role}-${Date.now()}`,
    name: trimmedName,
    email: normalizedEmail,
    password,
    role,
    department: role === 'admin' ? 'Faculty' : 'Student',
    avatarInitials,
  };

  writeCollection(STORAGE_KEYS.users, [...users, newUser]);

  const token = createToken(newUser.id);
  writeCollection(STORAGE_KEYS.session, token);
  return { user: newUser, token };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  await delay(350);

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('Email and password are required.');
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
  const user = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
  );

  if (!user) {
    throw new Error('Invalid email or password.');
  }

  const token = createToken(user.id);
  writeCollection(STORAGE_KEYS.session, token);
  return { user, token };
}

export async function getSession(token: string): Promise<User> {
  await delay(300);
  return validateToken(token);
}
