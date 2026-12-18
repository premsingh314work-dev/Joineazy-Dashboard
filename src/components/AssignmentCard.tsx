import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Pencil,
  Trash2,
  Users,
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
  const { users, currentUser, getAssignedStudents, isSubmittedBy, getSubmissionTimestamp } =
    useApp();
  const [showStudents, setShowStudents] = useState(false);

  const creator = users.find((u) => u.id === assignment.createdBy);
  const overdue = isAssignmentOverdue(assignment.dueDate);

  const studentSubmitted =
    role === 'student' && currentUser ? isSubmittedBy(assignment.id, currentUser.id) : false;
  const studentSubmittedAt =
    role === 'student' && currentUser
      ? getSubmissionTimestamp(assignment.id, currentUser.id)
      : null;

  const assignedStudents = role === 'admin' ? getAssignedStudents(assignment) : [];
  const submittedCount =
    role === 'admin'
      ? assignedStudents.filter((s) => isSubmittedBy(assignment.id, s.id)).length
      : 0;

  const isStudentOverdue = role === 'student' && !studentSubmitted && overdue;

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md dark:bg-slate-900 ${
        isStudentOverdue
          ? 'border-rose-300 dark:border-rose-900/70'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {assignment.title}
            </h3>

            {role === 'student' && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  studentSubmitted
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : isStudentOverdue
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                }`}
              >
                {studentSubmitted ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Submitted
                  </>
                ) : isStudentOverdue ? (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" /> Overdue
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" /> Pending
                  </>
                )}
              </span>
            )}

            {role === 'admin' && overdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                Past Due
              </span>
            )}
          </div>

          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {assignment.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                isStudentOverdue ? 'text-rose-600 dark:text-rose-400' : ''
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
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Drive Submission Folder
            </a>
          </div>
        </div>

        {role === 'student' && (
          <div className="shrink-0 sm:text-right">
            {studentSubmitted ? (
              <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <p className="font-semibold">Completed</p>
                {studentSubmittedAt && (
                  <p className="mt-0.5 text-[11px] opacity-80">
                    {new Date(studentSubmittedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRequestSubmit?.(assignment)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                Yes, I have submitted
              </button>
            )}
          </div>
        )}

        {role === 'admin' && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(assignment)}
              aria-label={`Edit ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(assignment)}
              aria-label={`Delete ${assignment.title}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>

      {role === 'admin' && (
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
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
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                const submitted = isSubmittedBy(assignment.id, student.id);
                return (
                  <div
                    key={student.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {student.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {student.department}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        submitted
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {submitted ? 'Submitted' : 'Not Submitted'}
                    </span>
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
