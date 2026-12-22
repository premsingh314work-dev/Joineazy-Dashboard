import {
  SEED_ACKNOWLEDGEMENTS,
  SEED_ASSIGNMENTS,
  SEED_GROUPS,
  STORAGE_KEYS,
} from '../data/seedData';
import type { Acknowledgement, Assignment, Group } from '../types';
import { delay, readCollection, validateToken, writeCollection } from './db';

export async function getAcknowledgementsForAssignment(
  assignmentId: string,
  token?: string
): Promise<Acknowledgement[]> {
  await delay(350);
  validateToken(token);

  const acknowledgements = readCollection<Acknowledgement[]>(
    STORAGE_KEYS.acknowledgements,
    SEED_ACKNOWLEDGEMENTS
  );
  return acknowledgements.filter((ack) => ack.assignmentId === assignmentId);
}

export async function acknowledge(
  assignmentId: string,
  studentId: string,
  submittedFileUrl?: string,
  token?: string
): Promise<Acknowledgement> {
  await delay(400);
  validateToken(token);

  const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  const assignment = assignments.find((a) => a.id === assignmentId);
  if (!assignment) {
    throw new Error('Assignment not found.');
  }

  const acknowledgements = readCollection<Acknowledgement[]>(
    STORAGE_KEYS.acknowledgements,
    SEED_ACKNOWLEDGEMENTS
  );

  const trimmedUrl = submittedFileUrl?.trim();
  const isLate = new Date() > new Date(assignment.deadline);
  const approvalStatus = isLate ? 'pending_approval' : 'approved';

  if (assignment.submissionType === 'group') {
    const groups = readCollection<Group[]>(STORAGE_KEYS.groups, SEED_GROUPS);
    const studentGroup = groups.find(
      (g) => g.courseId === assignment.courseId && g.memberIds.includes(studentId)
    );

    if (!studentGroup) {
      throw new Error('You are not part of any group. Create or join one to submit this assignment.');
    }
    if (studentGroup.leaderId !== studentId) {
      throw new Error('Only the group leader can acknowledge a group assignment.');
    }

    const alreadyAcknowledged = acknowledgements.some(
      (ack) => ack.assignmentId === assignmentId && ack.groupId === studentGroup.id
    );
    if (alreadyAcknowledged) {
      throw new Error('This assignment has already been acknowledged for your group.');
    }

    const newAck: Acknowledgement = {
      id: `ack-${Date.now()}`,
      assignmentId,
      groupId: studentGroup.id,
      acknowledgedBy: studentId,
      acknowledgedAt: new Date().toISOString(),
      isLate,
      approvalStatus,
      ...(trimmedUrl ? { submittedFileUrl: trimmedUrl } : {}),
    };

    writeCollection(STORAGE_KEYS.acknowledgements, [...acknowledgements, newAck]);
    return newAck;
  }

  const alreadyAcknowledged = acknowledgements.some(
    (ack) => ack.assignmentId === assignmentId && ack.studentId === studentId
  );
  if (alreadyAcknowledged) {
    throw new Error('You have already acknowledged this assignment.');
  }

  const newAck: Acknowledgement = {
    id: `ack-${Date.now()}`,
    assignmentId,
    studentId,
    acknowledgedBy: studentId,
    acknowledgedAt: new Date().toISOString(),
    isLate,
    approvalStatus,
    ...(trimmedUrl ? { submittedFileUrl: trimmedUrl } : {}),
  };

  writeCollection(STORAGE_KEYS.acknowledgements, [...acknowledgements, newAck]);
  return newAck;
}

export async function reviewAcknowledgement(
  id: string,
  decision: 'approved' | 'rejected',
  token?: string
): Promise<Acknowledgement> {
  await delay(350);
  const actor = validateToken(token);

  if (actor.role !== 'admin') {
    throw new Error('Only professors can review late submissions.');
  }

  const acknowledgements = readCollection<Acknowledgement[]>(
    STORAGE_KEYS.acknowledgements,
    SEED_ACKNOWLEDGEMENTS
  );
  const target = acknowledgements.find((ack) => ack.id === id);
  if (!target) {
    throw new Error('Acknowledgement record not found.');
  }

  const assignments = readCollection<Assignment[]>(STORAGE_KEYS.assignments, SEED_ASSIGNMENTS);
  const assignment = assignments.find((a) => a.id === target.assignmentId);
  if (!assignment || assignment.createdBy !== actor.id) {
    throw new Error('You can only review submissions for your own assignments.');
  }

  const updated: Acknowledgement = {
    ...target,
    approvalStatus: decision,
    reviewedAt: new Date().toISOString(),
  };

  writeCollection(
    STORAGE_KEYS.acknowledgements,
    acknowledgements.map((ack) => (ack.id === id ? updated : ack))
  );
  return updated;
}
