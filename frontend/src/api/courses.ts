import { SEED_COURSES, SEED_USERS, STORAGE_KEYS } from '../data/seedData';
import type { Course, User } from '../types';
import { delay, readCollection, requireSession } from './db';

export async function getCoursesForUser(userId: string): Promise<Course[]> {
  await delay(350);
  requireSession();

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  return courses.filter(
    (course) => course.professorId === userId || course.studentIds.includes(userId)
  );
}

export async function getCourseRoster(courseId: string): Promise<User[]> {
  await delay(300);
  requireSession();

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Course not found.');
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
  return users.filter((user) => course.studentIds.includes(user.id));
}

export async function getUsers(): Promise<User[]> {
  await delay(200);
  requireSession();
  return readCollection<User[]>(STORAGE_KEYS.users, SEED_USERS);
}
