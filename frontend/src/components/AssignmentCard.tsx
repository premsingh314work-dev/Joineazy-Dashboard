import { useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import type { Assignment, Role, SubmissionRecord } from "../types";
import { ProgressBar } from "./ProgressBar";

export function isAssignmentOverdue(deadline: string): boolean {
  if (!deadline) return false;
  const parsed = deadline.includes("T")
    ? new Date(deadline)
    : new Date(`${deadline}T23:59:59`);
  return !Number.isNaN(parsed.getTime()) && new Date() > parsed;
}

export function formatDateDDMMYYYY(dateInput: string): string {
  if (!dateInput) return "No date";
  const date = dateInput.includes("T")
    ? new Date(dateInput)
    : new Date(`${dateInput}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateInput;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTimeDDMMYYYY(isoString: string): string {
  if (!isoString) return "No date";
  const date = isoString.includes("T")
    ? new Date(isoString)
    : new Date(`${isoString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoString;
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${formatDateDDMMYYYY(isoString)}, ${hours}:${minutes}`;
}

export function formatDueDate(deadline: string): string {
  if (!deadline) return "No deadline";
  return formatDateTimeDDMMYYYY(deadline);
}

type StatusKey =
  | "overdue"
  | "pending"
  | "pending_approval"
  | "rejected"
  | "accepted_late"
  | "submitted";

interface StatusMeta {
  studentLabel: string;
  adminLabel: string;
  badgeClass: string;
  adminBadgeClass?: string;
}

const STATUS_META: Record<StatusKey, StatusMeta> = {
  overdue: {
    studentLabel: "Overdue",
    adminLabel: "Not submitted",
    badgeClass: "bg-[var(--danger-bg)] text-[var(--danger)]",
    adminBadgeClass: "bg-[var(--border)] text-[var(--text-secondary)]",
  },
  pending: {
    studentLabel: "Pending",
    adminLabel: "Not submitted",
    badgeClass: "bg-[var(--warning-bg)] text-[var(--warning)]",
    adminBadgeClass: "bg-[var(--border)] text-[var(--text-secondary)]",
  },
  pending_approval: {
    studentLabel: "Awaiting teacher approval",
    adminLabel: "Late submission pending",
    badgeClass: "bg-[var(--warning-bg)] text-[var(--warning)]",
  },
  rejected: {
    studentLabel: "Late submission rejected",
    adminLabel: "Rejected",
    badgeClass: "bg-[var(--danger-bg)] text-[var(--danger)]",
  },
  accepted_late: {
    studentLabel: "Late submission accepted",
    adminLabel: "Accepted late",
    badgeClass: "bg-[var(--success-bg)] text-[var(--success)]",
  },
  submitted: {
    studentLabel: "Submitted",
    adminLabel: "Submitted",
    badgeClass: "bg-[var(--success-bg)] text-[var(--success)]",
  },
};

function getSubmissionStatusMeta(
  record: SubmissionRecord | null,
  overdue: boolean,
): StatusMeta {
  if (!record) return STATUS_META[overdue ? "overdue" : "pending"];
  if (record.approvalStatus === "pending_approval")
    return STATUS_META.pending_approval;
  if (record.approvalStatus === "rejected") return STATUS_META.rejected;
  return STATUS_META[record.isLate ? "accepted_late" : "submitted"];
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

  const creator = users.find((user) => user.id === assignment.createdBy);
  const overdue = isAssignmentOverdue(assignment.deadline);

  const studentRecord =
    role === "student" && currentUser
      ? getSubmissionRecord(assignment.id, currentUser.id)
      : null;
  const studentStatus =
    role === "student" ? getSubmissionStatusMeta(studentRecord, overdue) : null;

  const assignedStudents =
    role === "admin" ? getAssignedStudents(assignment) : [];
  const submittedCount =
    role === "admin"
      ? assignedStudents.filter((student) =>
          isSubmittedBy(assignment.id, student.id),
        ).length
      : 0;
  const latePendingCount =
    role === "admin"
      ? assignedStudents.filter(
          (student) =>
            getSubmissionRecord(assignment.id, student.id)?.approvalStatus ===
            "pending_approval",
        ).length
      : 0;

  const isStudentOverdue = role === "student" && !studentRecord && overdue;
  const isStudentRejected =
    role === "student" && studentRecord?.approvalStatus === "rejected";

  return (
    <article
      className={`rounded-lg border bg-[var(--surface)] p-5 ${
        isStudentOverdue || isStudentRejected
          ? "border-[var(--danger)]"
          : "border-[var(--border)]"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {assignment.title}
            </h3>

            {role === "student" && studentStatus && (
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${studentStatus.badgeClass}`}
              >
                {studentStatus.studentLabel}
              </span>
            )}

            {role === "admin" && overdue && (
              <span className="rounded bg-[var(--danger-bg)] px-2 py-0.5 text-xs font-medium text-[var(--danger)]">
                Overdue
              </span>
            )}

            {role === "admin" && latePendingCount > 0 && (
              <span className="rounded bg-[var(--warning-bg)] px-2 py-0.5 text-xs font-medium text-[var(--warning)]">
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
                isStudentOverdue ? "text-[var(--danger)]" : ""
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Due {formatDueDate(assignment.deadline)}
            </span>

            {role === "student" && creator && (
              <span>Assigned by {creator.name}</span>
            )}

            {role === "admin" && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {assignment.assignedTo === "all"
                  ? `All Students (${assignedStudents.length})`
                  : `${assignedStudents.length} Selected Student${assignedStudents.length === 1 ? "" : "s"}`}
              </span>
            )}

            <a
              href={assignment.oneDriveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Drive Submission Folder
            </a>
          </div>
        </div>

        {role === "student" && studentStatus && (
          <div className="shrink-0 sm:text-right">
            {!studentRecord ? (
              <button
                type="button"
                onClick={() => onRequestSubmit?.(assignment)}
                className="inline-flex w-full items-center justify-center rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] sm:w-auto"
              >
                Yes, I have submitted
              </button>
            ) : (
              <div className="space-y-1.5">
                <div
                  className={`rounded-md px-3 py-2 text-xs font-medium ${studentStatus.badgeClass}`}
                >
                  {/* <p>{studentStatus.studentLabel}</p> */}
                  <p className="mt-0.5 text-[11px] opacity-85">
                    {studentRecord.approvalStatus === "rejected" &&
                    studentRecord.reviewedAt
                      ? `Reviewed on ${formatDateDDMMYYYY(studentRecord.reviewedAt)}`
                      : `Submitted on ${formatDateDDMMYYYY(studentRecord.submittedAt)}`}
                  </p>
                </div>

                {studentRecord.submittedFileUrl && (
                  <a
                    href={studentRecord.submittedFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Your Submitted File
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {role === "admin" && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(assignment)}
              aria-label={`Edit ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(assignment)}
              aria-label={`Delete ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--danger)]/20 bg-[var(--danger-bg)] px-3 py-1.5 text-xs font-medium text-[var(--danger)] transition-opacity hover:opacity-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>

      {role === "admin" && (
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
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--border)]"
            >
              <span>
                {showStudents
                  ? "Hide Student Statuses"
                  : "View Student Statuses"}
              </span>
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
                const statusMeta = getSubmissionStatusMeta(record, overdue);

                return (
                  <div
                    key={student.id}
                    className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">
                          {student.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {student.department}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                          statusMeta.adminBadgeClass || statusMeta.badgeClass
                        }`}
                      >
                        {statusMeta.adminLabel}
                      </span>
                    </div>

                    {record && (
                      <div className="space-y-1 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--text-secondary)]">
                        <p>
                          Submitted:{" "}
                          <span className="font-medium text-[var(--text-primary)]">
                            {formatDateTimeDDMMYYYY(record.submittedAt)}
                          </span>
                        </p>
                        {record.submittedFileUrl && (
                          <a
                            href={record.submittedFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open Submitted Work
                          </a>
                        )}
                      </div>
                    )}

                    {record?.approvalStatus === "pending_approval" && (
                      <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            reviewLateSubmission(
                              assignment.id,
                              student.id,
                              "approved",
                            )
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[var(--success)] px-2 py-1 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90"
                        >
                          <Check className="h-3 w-3" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            reviewLateSubmission(
                              assignment.id,
                              student.id,
                              "rejected",
                            )
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[var(--danger)] px-2 py-1 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90"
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
