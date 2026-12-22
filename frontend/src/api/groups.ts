import { SEED_ACKNOWLEDGEMENTS, SEED_COURSES, SEED_GROUPS, STORAGE_KEYS } from '../data/seedData';
import type { Acknowledgement, Course, Group } from '../types';
import { delay, readCollection, requireSession, writeCollection } from './db';

export async function getGroupsByCourse(courseId: string): Promise<Group[]> {
  await delay(350);
  requireSession();

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  return groups.filter((group) => group.courseId === courseId);
}

export async function createGroup(
  courseId: string,
  name: string,
  leaderId: string
): Promise<Group> {
  await delay(400);
  requireSession();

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

export async function joinGroup(groupId: string, studentId: string): Promise<Group> {
  await delay(350);
  requireSession();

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

export async function leaveGroup(groupId: string): Promise<void> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'student') {
    throw new Error('Only students can leave a group.');
  }

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  const target = groups.find((g) => g.id === groupId);
  if (!target) {
    throw new Error('Group not found.');
  }
  if (!target.memberIds.includes(actor.id)) {
    throw new Error('You are not a member of this group.');
  }
  if (target.leaderId === actor.id) {
    throw new Error('The group leader cannot leave the group. Delete it when no other members remain.');
  }

  const acknowledgements = readCollection<Acknowledgement[]>(
    STORAGE_KEYS.acknowledgements,
    SEED_ACKNOWLEDGEMENTS
  );
  if (acknowledgements.some((ack) => ack.groupId === groupId)) {
    throw new Error('Cannot leave a group that has already acknowledged an assignment.');
  }

  const updated: Group = {
    ...target,
    memberIds: target.memberIds.filter((id) => id !== actor.id),
  };

  writeCollection(
    STORAGE_KEYS.groups,
    groups.map((g) => (g.id === groupId ? updated : g))
  );
}

export async function deleteGroup(groupId: string): Promise<void> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'student') {
    throw new Error('Only students can delete a group.');
  }

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  const target = groups.find((g) => g.id === groupId);
  if (!target) {
    throw new Error('Group not found.');
  }
  if (target.leaderId !== actor.id) {
    throw new Error('Only the group leader can delete this group.');
  }
  if (target.memberIds.length > 1) {
    throw new Error('Cannot delete a group while other members are still in it.');
  }

  const acknowledgements = readCollection<Acknowledgement[]>(
    STORAGE_KEYS.acknowledgements,
    SEED_ACKNOWLEDGEMENTS
  );
  if (acknowledgements.some((ack) => ack.groupId === groupId)) {
    throw new Error('Cannot delete a group that has already acknowledged an assignment.');
  }

  writeCollection(
    STORAGE_KEYS.groups,
    groups.filter((g) => g.id !== groupId)
  );
}
