import { SEED_COURSES, STORAGE_KEYS } from '../data/seedData';
import type { Course } from '../types';
import { delay, readCollection, validateToken } from './db';

export async function getCoursesForUser(userId: string, token?: string): Promise<Course[]> {
  await delay(350);
  validateToken(token);

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  return courses.filter(
    (course) => course.professorId === userId || course.studentIds.includes(userId)
  );
}
