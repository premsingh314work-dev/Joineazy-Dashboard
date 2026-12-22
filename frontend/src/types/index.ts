export type Role = 'admin' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  // Plain-text password for mock localStorage auth only (no backend).
  password: string;
  role: Role;
  department: string;
  avatarInitials: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  description?: string;
  professorId: string;
  studentIds: string[];
}

export type SubmissionType = 'individual' | 'group';

export type AssignedTo = 'all' | string[];

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  deadline: string;
  oneDriveLink: string;
  submissionType: SubmissionType;
  createdBy: string;
  assignedTo: AssignedTo;
  createdAt: string;
}

export interface AssignmentPayload {
  courseId?: string;
  title: string;
  description: string;
  deadline: string;
  oneDriveLink: string;
  submissionType?: SubmissionType;
  assignedTo: AssignedTo;
}

export type GroupScope = 'course' | 'assignment';

export interface Group {
  id: string;
  courseId: string;
  name: string;
  scope: GroupScope;
  assignmentId?: string;
  leaderId: string;
  memberIds: string[];
}

export type SubmissionApprovalStatus = 'approved' | 'pending_approval' | 'rejected';

export interface Acknowledgement {
  id: string;
  assignmentId: string;
  studentId?: string;
  groupId?: string;
  acknowledgedBy: string;
  acknowledgedAt: string;
  isLate: boolean;
  approvalStatus: SubmissionApprovalStatus;
  reviewedAt?: string;
  submittedFileUrl?: string;
}

export interface SubmissionRecord {
  submittedAt: string;
  isLate: boolean;
  approvalStatus: SubmissionApprovalStatus;
  submittedFileUrl?: string;
  reviewedAt?: string;
}

/** Map of assignmentId -> { [studentId]: SubmissionRecord } */
export type SubmissionMap = Record<string, Record<string, SubmissionRecord>>;
