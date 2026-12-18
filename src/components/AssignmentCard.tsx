import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Hourglass,
  Pencil,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Assignment, Role } from '../types';
import { ProgressBar } from './ProgressBar';

export function isAssignmentOverdue(dueDate: string): boolean {
  if (!dueDate) return false;
  return new Date(`${dueDate}T23:59:59`) < new Date();
}

export function formatDueDate(dueDate: string): string {
  if (!dueDate) return 'No due date';
  return new Date(`${dueDate}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface AssignmentCardProps {
  assignment: Assignment;
  role: Role;
  onRequestSubmit?: (assignment: Assignment) => void;
  onEdit?: (assignment: Assignment) => void;
  onDelete?: (assignment: Assignment) => void;
}

export function AssignmentCard({
  assignment,
  role,
  onRequestSubmit,
  onEdit,
  onDelete,
}: AssignmentCardProps) {
  const {
    users,
    currentUser,
    getAssignedStudents,
    getSubmissionRecord,
    isSubmittedBy,
    reviewLateSubmission,
  } = useApp();
  const [showStudents, setShowStudents] = useState(false);

  const creator = users.find((u) => u.id === assignment.createdBy);
  const overdue = isAssignmentOverdue(assignment.dueDate);

  const studentRecord =
    role === 'student' && currentUser
      ? getSubmissionRecord(assignment.id, currentUser.id)
      : null;

  const assignedStudents = role === 'admin' ? getAssignedStudents(assignment) : [];
  const submittedCount =
    role === 'admin'
      ? assignedStudents.filter((s) => isSubmittedBy(assignment.id, s.id)).length
      : 0;
  const latePendingCount =
    role === 'admin'
      ? assignedStudents.filter(
          (s) => getSubmissionRecord(assignment.id, s.id)?.approvalStatus === 'pending_approval'
        ).length
      : 0;

  const isStudentOverdue = role === 'student' && !studentRecord && overdue;
  const isStudentRejected =
    role === 'student' && studentRecord?.approvalStatus === 'rejected';

  const getStudentBadge = () => {
    if (!studentRecord) {
      if (overdue) {
        return {
          label: 'Overdue',
          classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
          icon: <AlertCircle className="h-3.5 w-3.5" />,
        };
      }
      return {
        label: 'Pending',
        classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
        icon: <Clock className="h-3.5 w-3.5" />,
      };
    }

    if (studentRecord.approvalStatus === 'pending_approval') {
      return {
        label: 'Awaiting teacher approval',
        classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
        icon: <Hourglass className="h-3.5 w-3.5" />,
      };
    }

    if (studentRecord.approvalStatus === 'rejected') {
      return {
        label: 'Late submission rejected',
        classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
        icon: <XCircle className="h-3.5 w-3.5" />,
      };
    }

    if (studentRecord.isLate) {
      return {
        label: 'Late submission accepted',
        classes: 'bg-[var(--success-bg)] text-[var(--success)]',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      };
    }

    return {
      label: 'Submitted',
      classes: 'bg-[var(--success-bg)] text-[var(--success)]',
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    };
  };

  const studentBadge = role === 'student' ? getStudentBadge() : null;

  return (
    <article
      className={`rounded-2xl border bg-[var(--surface)] p-5 shadow-xs transition hover:shadow-md ${
        isStudentOverdue || isStudentRejected
          ? 'border-[var(--danger)]'
          : 'border-[var(--border)]'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)]">{assignment.title}</h3>

            {role === 'student' && studentBadge && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${studentBadge.classes}`}
              >
                {studentBadge.icon} {studentBadge.label}
              </span>
            )}

            {role === 'admin' && overdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--danger-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--danger)]">
                Past Due
              </span>
            )}

            {role === 'admin' && latePendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--warning)]">
                <Hourglass className="h-3 w-3" />
                {latePendingCount} late pending
              </span>
            )}
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {assignment.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                isStudentOverdue ? 'text-[var(--danger)]' : ''
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Due {formatDueDate(assignment.dueDate)}
            </span>

            {role === 'student' && creator && <span>Assigned by {creator.name}</span>}

            {role === 'admin' && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {assignment.assignedTo === 'all'
                  ? `All Students (${assignedStudents.length})`
                  : `${assignedStudents.length} Selected Student${assignedStudents.length === 1 ? '' : 's'}`}
              </span>
            )}

            <a
              href={assignment.driveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Drive Submission Folder
            </a>
          </div>
        </div>

        {role === 'student' && (
          <div className="shrink-0 sm:text-right">
            {!studentRecord ? (
              <button
                type="button"
                onClick={() => onRequestSubmit?.(assignment)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-xs font-semibold text-[var(--text-light)] shadow-xs transition hover:bg-[var(--primary-hover)] sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                Yes, I have submitted
              </button>
            ) : studentRecord.approvalStatus === 'pending_approval' ? (
              <div className="rounded-xl bg-[var(--warning-bg)] px-3.5 py-2 text-xs font-medium text-[var(--warning)]">
                <p className="font-semibold">Awaiting teacher approval</p>
                <p className="mt-0.5 text-[11px] opacity-85">
                  Submitted {new Date(studentRecord.submittedAt).toLocaleDateString()}
                </p>
              </div>
            ) : studentRecord.approvalStatus === 'rejected' ? (
              <div className="rounded-xl bg-[var(--danger-bg)] px-3.5 py-2 text-xs font-medium text-[var(--danger)]">
                <p className="font-semibold">Late submission rejected</p>
                {studentRecord.reviewedAt && (
                  <p className="mt-0.5 text-[11px] opacity-85">
                    Reviewed {new Date(studentRecord.reviewedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-[var(--success-bg)] px-3.5 py-2 text-xs font-medium text-[var(--success)]">
                <p className="font-semibold">
                  {studentRecord.isLate ? 'Late submission accepted' : 'Submitted'}
                </p>
                <p className="mt-0.5 text-[11px] opacity-85">
                  {new Date(studentRecord.submittedAt).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        )}

        {role === 'admin' && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(assignment)}
              aria-label={`Edit ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--background)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(assignment)}
              aria-label={`Delete ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/20 bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)] transition hover:opacity-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>

      {role === 'admin' && (
        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <ProgressBar
                value={submittedCount}
                max={assignedStudents.length}
                label={`Class Completion: ${submittedCount} of ${assignedStudents.length} submitted`}
                size="sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowStudents((prev) => !prev)}
              aria-expanded={showStudents}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--border)]"
            >
              <span>{showStudents ? 'Hide Student Statuses' : 'View Student Statuses'}</span>
              {showStudents ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {showStudents && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {assignedStudents.map((student) => {
                const record = getSubmissionRecord(assignment.id, student.id);

                let statusLabel = 'Not submitted';
                let statusClasses = 'bg-[var(--border)] text-[var(--text-secondary)]';

                if (record) {
                  if (record.approvalStatus === 'pending_approval') {
                    statusLabel = 'Late submission pending';
                    statusClasses = 'bg-[var(--warning-bg)] text-[var(--warning)]';
                  } else if (record.approvalStatus === 'rejected') {
                    statusLabel = 'Rejected';
                    statusClasses = 'bg-[var(--danger-bg)] text-[var(--danger)]';
                  } else if (record.isLate) {
                    statusLabel = 'Accepted late';
                    statusClasses = 'bg-[var(--success-bg)] text-[var(--success)]';
                  } else {
                    statusLabel = 'Submitted';
                    statusClasses = 'bg-[var(--success-bg)] text-[var(--success)]';
                  }
                }

                return (
                  <div
                    key={student.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--text-primary)]">
                          {student.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {student.department}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusClasses}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {record?.approvalStatus === 'pending_approval' && (
                      <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            reviewLateSubmission(assignment.id, student.id, 'approved')
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--success)] px-2 py-1 text-[11px] font-semibold text-[var(--text-light)] transition hover:opacity-90"
                        >
                          <Check className="h-3 w-3" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            reviewLateSubmission(assignment.id, student.id, 'rejected')
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--danger)] px-2 py-1 text-[11px] font-semibold text-[var(--text-light)] transition hover:opacity-90"
                        >
                          <X className="h-3 w-3" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
