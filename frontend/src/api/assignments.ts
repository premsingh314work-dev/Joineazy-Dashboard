import {
  SEED_ACKNOWLEDGEMENTS,
  SEED_ASSIGNMENTS,
  SEED_COURSES,
  STORAGE_KEYS,
} from '../data/seedData';
import type { Acknowledgement, AssignedTo, Assignment, Course, SubmissionType } from '../types';
import { delay, readCollection, requireSession, writeCollection } from './db';

export interface CreateAssignmentInput {
  courseId: string;
  title: string;
  description: string;
  deadline: string;
  oneDriveLink: string;
  submissionType: SubmissionType;
  assignedTo?: AssignedTo;
}

function normalizeAssignment(assignment: Assignment): Assignment {
  return {
    ...assignment,
    assignedTo: assignment.assignedTo ?? 'all',
  };
}

export async function getAssignmentsByCourse(courseId: string): Promise<Assignment[]> {
  await delay(350);
  requireSession();

  const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  return assignments
    .filter((assignment) => assignment.courseId === courseId)
    .map(normalizeAssignment);
}

export async function createAssignment(input: CreateAssignmentInput): Promise<Assignment> {
  await delay(400);
  const actor = requireSession();

  if (actor.role !== 'admin') {
    throw new Error('Only professors can create assignments.');
  }

  const courses = readCollection<Course[]>(STORAGE_KEYS.courses, SEED_COURSES);
  const course = courses.find((c) => c.id === input.courseId);
  if (!course) {
    throw new Error('Course not found.');
  }
  if (course.professorId !== actor.id) {
    throw new Error('You can only create assignments for your own courses.');
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const oneDriveLink = input.oneDriveLink.trim();

  if (!title) throw new Error('Assignment title is required.');
  if (!description) throw new Error('Assignment description is required.');
  if (!input.deadline || Number.isNaN(new Date(input.deadline).getTime())) {
    throw new Error('Valid deadline is required.');
  }
  if (new Date(input.deadline) <= new Date()) {
    throw new Error('Deadline must be in the future.');
  }
  if (!/^https?:\/\/.+/i.test(oneDriveLink)) {
    throw new Error('Enter a valid OneDrive URL starting with http:// or https://.');
  }

  const resolvedAssignedTo: AssignedTo =
    input.submissionType === 'group' ? 'all' : (input.assignedTo ?? 'all');

  if (Array.isArray(resolvedAssignedTo) && resolvedAssignedTo.length === 0) {
    throw new Error('Select at least one student.');
  }

  const newAssignment: Assignment = {
    id: `asgn-${Date.now()}`,
    courseId: course.id,
    title,
    description,
    deadline: input.deadline,
    oneDriveLink,
    submissionType: input.submissionType,
    createdBy: actor.id,
    assignedTo: resolvedAssignedTo,
    createdAt: new Date().toISOString(),
  };

  const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  writeCollection(STORAGE_KEYS.assignments, [newAssignment, ...assignments]);
  return newAssignment;
}

export async function updateAssignment(
  id: string,
  updates: Partial<Omit<CreateAssignmentInput, 'courseId'>>
): Promise<Assignment> {
  await delay(350);
  const actor = requireSession();

  if (actor.role !== 'admin') {
    throw new Error('Only professors can edit assignments.');
  }

  const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  const rawExisting = assignments.find((a) => a.id === id);
  if (!rawExisting) {
    throw new Error('Assignment not found.');
  }
  const existing = normalizeAssignment(rawExisting);
  if (existing.createdBy !== actor.id) {
    throw new Error('You can only edit assignments you created.');
  }

  if (updates.oneDriveLink !== undefined && !/^https?:\/\/.+/i.test(updates.oneDriveLink.trim())) {
    throw new Error('Enter a valid OneDrive URL starting with http:// or https://.');
  }
  if (updates.deadline !== undefined && Number.isNaN(new Date(updates.deadline).getTime())) {
    throw new Error('Valid deadline is required.');
  }

  const nextSubmissionType = updates.submissionType ?? existing.submissionType;
  let nextAssignedTo: AssignedTo =
    nextSubmissionType === 'group' ? 'all' : (updates.assignedTo ?? existing.assignedTo);

  if (nextSubmissionType === 'individual' && Array.isArray(nextAssignedTo)) {
    if (nextAssignedTo.length === 0) {
      throw new Error('Select at least one student.');
    }
    const acknowledgements = readCollection<Acknowledgement[]>(
      STORAGE_KEYS.acknowledgements,
      SEED_ACKNOWLEDGEMENTS
    );
    const ackedStudentIds = new Set(
      acknowledgements
        .filter((ack) => ack.assignmentId === id && ack.studentId)
        .map((ack) => ack.studentId as string)
    );
    const missingAcked = [...ackedStudentIds].some(
      (studentId) => !nextAssignedTo.includes(studentId)
    );
    if (missingAcked) {
      throw new Error('Cannot remove a student who has already acknowledged this assignment.');
    }
    nextAssignedTo = [...new Set(nextAssignedTo)];
  }

  const updated: Assignment = {
    ...existing,
    ...updates,
    submissionType: nextSubmissionType,
    assignedTo: nextAssignedTo,
    title: updates.title !== undefined ? updates.title.trim() : existing.title,
    description:
      updates.description !== undefined ? updates.description.trim() : existing.description,
    oneDriveLink:
      updates.oneDriveLink !== undefined ? updates.oneDriveLink.trim() : existing.oneDriveLink,
  };

  writeCollection(
    STORAGE_KEYS.assignments,
    assignments.map((a) => (a.id === id ? updated : a))
  );
  return updated;
}
