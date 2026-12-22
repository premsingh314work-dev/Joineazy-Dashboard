import { SEED_COURSES, SEED_USERS, STORAGE_KEYS } from '../data/seedData';
import type { Course, User } from '../types';
import { delay, readCollection, requireSession, writeCollection } from './db';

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

export async function createCourse(
  name: string,
  code: string,
  description?: string
): Promise<Course> {
  await delay(400);
  const actor = requireSession();

  if (actor.role !== 'admin') {
    throw new Error('Only professors can create courses.');
  }

  const trimmedName = name.trim();
  const trimmedCode = code.trim().toUpperCase();
  const trimmedDescription = description?.trim();

  if (!trimmedName) {
    throw new Error('Course name is required.');
  }
  if (!trimmedCode) {
    throw new Error('Course code is required.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const duplicateCode = courses.some(
    (course) => course.code.trim().toLowerCase() === trimmedCode.toLowerCase()
  );
  if (duplicateCode) {
    throw new Error('A course with this code already exists.');
  }

  const newCourse: Course = {
    id: `course-${Date.now()}`,
    name: trimmedName,
    code: trimmedCode,
    ...(trimmedDescription ? { description: trimmedDescription } : {}),
    professorId: actor.id,
    studentIds: [],
  };

  writeCollection(STORAGE_KEYS.courses, [...courses, newCourse]);
  return newCourse;
}

export async function updateCourse(
  courseId: string,
  updates: { name?: string; code?: string; description?: string }
): Promise<Course> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'admin') {
    throw new Error('Only professors can edit courses.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const existing = courses.find((course) => course.id === courseId);
  if (!existing) {
    throw new Error('Course not found.');
  }
  if (existing.professorId !== actor.id) {
    throw new Error('You can only edit courses you teach.');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const nextCode = updates.code !== undefined ? updates.code.trim().toUpperCase() : existing.code;
  const nextDescription =
    updates.description !== undefined ? updates.description.trim() : existing.description;

  if (!nextName) {
    throw new Error('Course name is required.');
  }
  if (!nextCode) {
    throw new Error('Course code is required.');
  }

  const duplicateCode = courses.some(
    (course) =>
      course.id !== courseId && course.code.trim().toLowerCase() === nextCode.toLowerCase()
  );
  if (duplicateCode) {
    throw new Error('A course with this code already exists.');
  }

  const updated: Course = {
    ...existing,
    name: nextName,
    code: nextCode,
    description: nextDescription || undefined,
  };

  writeCollection(
    STORAGE_KEYS.courses,
    courses.map((course) => (course.id === courseId ? updated : course))
  );
  return updated;
}

export async function getAvailableCourses(): Promise<Course[]> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'student') {
    throw new Error('Only students can browse available courses.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  return courses.filter((course) => !course.studentIds.includes(actor.id));
}

export async function enrollInCourse(courseId: string): Promise<Course> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'student') {
    throw new Error('Only students can enroll in courses.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const target = courses.find((course) => course.id === courseId);
  if (!target) {
    throw new Error('Course not found.');
  }
  if (target.studentIds.includes(actor.id)) {
    throw new Error('You are already enrolled in this course.');
  }

  const updated: Course = {
    ...target,
    studentIds: [...target.studentIds, actor.id],
  };

  writeCollection(
    STORAGE_KEYS.courses,
    courses.map((course) => (course.id === courseId ? updated : course))
  );
  return updated;
}
