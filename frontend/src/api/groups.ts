import {
  SEED_ACKNOWLEDGEMENTS,
  SEED_ASSIGNMENTS,
  SEED_COURSES,
  SEED_GROUPS,
  STORAGE_KEYS,
} from '../data/seedData';
import type { Acknowledgement, Assignment, Course, Group, GroupScope } from '../types';
import { normalizeGroup } from '../utils/groups';
import { delay, readCollection, requireSession, writeCollection } from './db';

export interface CreateGroupOptions {
  scope?: GroupScope;
  assignmentId?: string;
}

export async function getGroupsByCourse(courseId: string): Promise<Group[]> {
  await delay(350);
  requireSession();

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
  return groups.map(normalizeGroup).filter((group) => group.courseId === courseId);
}

export async function createGroup(
  courseId: string,
  name: string,
  options: CreateGroupOptions = {}
): Promise<Group> {
  await delay(400);
  const actor = requireSession();

  const scope: GroupScope = options.scope ?? 'course';
  const assignmentId = scope === 'assignment' ? options.assignmentId : undefined;
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error('Group name is required.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Course not found.');
  }
  if (!course.studentIds.includes(actor.id)) {
    throw new Error('You must be enrolled in this course to create a group.');
  }

  if (scope === 'assignment') {
    if (!assignmentId) {
      throw new Error('Assignment ID is required for an assignment-only group.');
    }
    const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
    const assignment = assignments.find((a) => a.id === assignmentId && a.courseId === courseId);
    if (!assignment || assignment.submissionType !== 'group') {
      throw new Error('Group assignment not found in this course.');
    }
  }

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS).map(normalizeGroup);

  if (scope === 'course') {
    const alreadyInReusable = groups.some(
      (g) => g.courseId === courseId && g.scope === 'course' && g.memberIds.includes(actor.id)
    );
    if (alreadyInReusable) {
      throw new Error('You are already in a reusable group for this course.');
    }
  } else {
    const alreadyInAssignmentGroup = groups.some(
      (g) =>
        g.scope === 'assignment' &&
        g.assignmentId === assignmentId &&
        g.memberIds.includes(actor.id)
    );
    if (alreadyInAssignmentGroup) {
      throw new Error('You are already in a group for this assignment.');
    }
  }

  const duplicateName = groups.some(
    (g) =>
      g.courseId === courseId &&
      g.scope === scope &&
      (scope === 'course' || g.assignmentId === assignmentId) &&
      g.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (duplicateName) {
    throw new Error('A group with this name already exists here.');
  }

  const newGroup: Group = {
    id: `group-${Date.now()}`,
    courseId,
    name: trimmedName,
    scope,
    ...(assignmentId ? { assignmentId } : {}),
    leaderId: actor.id,
    memberIds: [actor.id],
  };

  writeCollection(STORAGE_KEYS.groups, [...groups, newGroup]);
  return newGroup;
}

export async function joinGroup(groupId: string): Promise<Group> {
  await delay(350);
  const actor = requireSession();

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS).map(normalizeGroup);
  const target = groups.find((g) => g.id === groupId);
  if (!target) {
    throw new Error('Group not found.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === target.courseId);
  if (!course || !course.studentIds.includes(actor.id)) {
    throw new Error('You must be enrolled in this course to join this group.');
  }

  if (target.memberIds.includes(actor.id)) {
    throw new Error('You are already a member of this group.');
  }

  if (target.scope === 'course') {
    const alreadyInReusable = groups.some(
      (g) =>
        g.courseId === target.courseId && g.scope === 'course' && g.memberIds.includes(actor.id)
    );
    if (alreadyInReusable) {
      throw new Error('You are already in a reusable group for this course.');
    }
  } else {
    const alreadyInAssignmentGroup = groups.some(
      (g) =>
        g.scope === 'assignment' &&
        g.assignmentId === target.assignmentId &&
        g.memberIds.includes(actor.id)
    );
    if (alreadyInAssignmentGroup) {
      throw new Error('You are already in a group for this assignment.');
    }
  }

  const updated: Group = {
    ...target,
    memberIds: [...target.memberIds, actor.id],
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

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS).map(normalizeGroup);
  const target = groups.find((g) => g.id === groupId);
  if (!target) {
    throw new Error('Group not found.');
  }
  if (!target.memberIds.includes(actor.id)) {
    throw new Error('You are not a member of this group.');
  }
  if (target.leaderId === actor.id) {
    throw new Error('The group leader cannot leave the group. Delete it instead when empty.');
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

  const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS).map(normalizeGroup);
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
