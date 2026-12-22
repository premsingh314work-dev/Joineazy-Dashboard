import { SEED_COURSES, SEED_GROUPS, STORAGE_KEYS } from '../data/seedData';
import type { Course, Group } from '../types';
import { delay, readCollection, validateToken, writeCollection } from './db';

export async function getGroupsByCourse(courseId: string, token?: string): Promise<Group[]> {
  await delay(350);
  validateToken(token);

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  return groups.filter((group) => group.courseId === courseId);
}

export async function createGroup(
  courseId: string,
  name: string,
  leaderId: string,
  token?: string
): Promise<Group> {
  await delay(400);
  validateToken(token);

  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error('Group name is required.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Course not found.');
  }
  if (!course.studentIds.includes(leaderId)) {
    throw new Error('You must be enrolled in this course to create a group.');
  }

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  const alreadyInGroup = groups.some(
    (g) => g.courseId === courseId && g.memberIds.includes(leaderId)
  );
  if (alreadyInGroup) {
    throw new Error('You are already a member of a group in this course.');
  }

  const duplicateName = groups.some(
    (g) => g.courseId === courseId && g.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (duplicateName) {
    throw new Error('A group with this name already exists in this course.');
  }

  const newGroup: Group = {
    id: `group-${Date.now()}`,
    courseId,
    name: trimmedName,
    leaderId,
    memberIds: [leaderId],
  };

  writeCollection(STORAGE_KEYS.groups, [...groups, newGroup]);
  return newGroup;
}

export async function joinGroup(
  groupId: string,
  studentId: string,
  token?: string
): Promise<Group> {
  await delay(350);
  validateToken(token);

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  const target = groups.find((g) => g.id === groupId);
  if (!target) {
    throw new Error('Group not found.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === target.courseId);
  if (!course || !course.studentIds.includes(studentId)) {
    throw new Error('You must be enrolled in this course to join this group.');
  }

  const alreadyInCourseGroup = groups.some(
    (g) => g.courseId === target.courseId && g.memberIds.includes(studentId)
  );
  if (alreadyInCourseGroup) {
    throw new Error('You are already in a group for this course.');
  }

  const updated: Group = {
    ...target,
    memberIds: [...target.memberIds, studentId],
  };

  writeCollection(
    STORAGE_KEYS.groups,
    groups.map((g) => (g.id === groupId ? updated : g))
  );
  return updated;
}
