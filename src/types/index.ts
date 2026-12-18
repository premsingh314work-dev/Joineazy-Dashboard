export type Role = 'admin' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  avatarInitials: string;
}

export type AssignedTo = 'all' | string[];

export interface Assignment {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  driveLink: string;
  createdBy: string;
  assignedTo: AssignedTo;
  createdAt: string;
}

export interface AssignmentPayload {
  title: string;
  description: string;
  dueDate: string;
  driveLink: string;
  assignedTo: AssignedTo;
}

/** Map of assignmentId -> { [studentId]: isoTimestamp } */
export type SubmissionMap = Record<string, Record<string, string>>;
