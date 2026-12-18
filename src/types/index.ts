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

export type SubmissionApprovalStatus = 'approved' | 'pending_approval' | 'rejected';

export interface SubmissionRecord {
  submittedAt: string;
  isLate: boolean;
  approvalStatus: SubmissionApprovalStatus;
  submittedFileUrl?: string;
  reviewedAt?: string;
}

/** Map of assignmentId -> { [studentId]: SubmissionRecord } */
export type SubmissionMap = Record<string, Record<string, SubmissionRecord>>;
