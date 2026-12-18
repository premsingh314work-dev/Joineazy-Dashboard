import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Search,
} from 'lucide-react';
import { AssignmentCard, isAssignmentOverdue } from '../components/AssignmentCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';

type StatusFilter = 'all' | 'pending' | 'submitted' | 'overdue';
type SortOrder = 'due-asc' | 'due-desc';

export function StudentDashboard() {
  const {
    currentUser,
    assignments,
    isLoading,
    error,
    clearError,
    getSubmissionRecord,
    isSubmittedBy,
    markSubmitted,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('due-asc');
  const [pendingSubmitAssignment, setPendingSubmitAssignment] = useState<Assignment | null>(null);

  const myAssignments = useMemo(() => {
    if (!currentUser) return [];
    return assignments.filter(
      (a) =>
        a.assignedTo === 'all' ||
        (Array.isArray(a.assignedTo) && a.assignedTo.includes(currentUser.id))
    );
  }, [assignments, currentUser]);

  const stats = useMemo(() => {
    if (!currentUser) return { total: 0, submitted: 0, pending: 0, overdue: 0 };
    let submitted = 0;
    let overdue = 0;
    let pending = 0;

    for (const asgn of myAssignments) {
      const record = getSubmissionRecord(asgn.id, currentUser.id);
      if (record?.approvalStatus === 'approved') {
        submitted += 1;
      } else if (record?.approvalStatus === 'pending_approval') {
        pending += 1;
      } else if (record?.approvalStatus === 'rejected' || isAssignmentOverdue(asgn.dueDate)) {
        overdue += 1;
      } else {
        pending += 1;
      }
    }
    return { total: myAssignments.length, submitted, pending, overdue };
  }, [myAssignments, currentUser, getSubmissionRecord]);

  const filteredAssignments = useMemo(() => {
    if (!currentUser) return [];
    const q = searchQuery.trim().toLowerCase();

    return myAssignments
      .filter((asgn) => {
        const record = getSubmissionRecord(asgn.id, currentUser.id);
        const isApproved = isSubmittedBy(asgn.id, currentUser.id);
        const isAwaiting = record?.approvalStatus === 'pending_approval';
        const isRejected = record?.approvalStatus === 'rejected';
        const isOver = !record && isAssignmentOverdue(asgn.dueDate);

        if (statusFilter === 'submitted' && !isApproved) return false;
        if (statusFilter === 'pending' && (isApproved || isOver || isRejected)) return false;
        if (statusFilter === 'overdue' && !(isOver || isRejected || isAwaiting)) return false;

        if (q) {
          const matchesTitle = asgn.title.toLowerCase().includes(q);
          const matchesDesc = asgn.description.toLowerCase().includes(q);
          if (!matchesTitle && !matchesDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.dueDate).getTime();
        const timeB = new Date(b.dueDate).getTime();
        return sortOrder === 'due-asc' ? timeA - timeB : timeB - timeA;
      });
  }, [
    myAssignments,
    currentUser,
    getSubmissionRecord,
    isSubmittedBy,
    statusFilter,
    searchQuery,
    sortOrder,
  ]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-[var(--border)]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[var(--border)]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[var(--border)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Overall Progress */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              My Assignments
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Track your deadlines, open Drive folders, and confirm submissions.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-[var(--success-bg)] px-4 py-2.5 text-[var(--primary)]">
            <BookOpenCheck className="h-5 w-5" />
            <span className="text-sm font-bold">
              {stats.submitted} of {stats.total} submitted
            </span>
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar
            value={stats.submitted}
            max={stats.total}
            label="Overall Completion Progress"
            size="lg"
          />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
              Submitted
            </div>
            <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {stats.submitted}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--warning)]" />
              Pending
            </div>
            <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">{stats.pending}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <AlertCircle className="h-3.5 w-3.5 text-[var(--danger)]" />
              Overdue
            </div>
            <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">{stats.overdue}</p>
          </div>
        </div>
      </section>

      {/* Search, Filter & Sort */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assignments..."
            aria-label="Search assignments"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3.5 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--primary)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pending', 'overdue', 'submitted'] as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === status
                  ? 'bg-[var(--primary)] text-[var(--text-light)] shadow-xs'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--background)] hover:text-[var(--text-primary)]'
              }`}
            >
              {status}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--background)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder === 'due-asc' ? 'Due Soonest' : 'Due Latest'}
          </button>
        </div>
      </section>

      {/* Assignments List */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No assignments match your current filter.
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {myAssignments.length === 0
              ? 'You have no assignments assigned yet.'
              : 'Try clearing your search or selecting "All".'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              role="student"
              onRequestSubmit={(asgn) => setPendingSubmitAssignment(asgn)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingSubmitAssignment)}
        onClose={() => setPendingSubmitAssignment(null)}
        onConfirm={() => {
          if (pendingSubmitAssignment) {
            markSubmitted(pendingSubmitAssignment.id);
          }
        }}
        title="Confirm Final Submission"
        message={
          pendingSubmitAssignment
            ? isAssignmentOverdue(pendingSubmitAssignment.dueDate)
              ? `The deadline for "${pendingSubmitAssignment.title}" has passed. Confirming will submit your work as a late submission awaiting teacher approval.`
              : `Are you sure you have uploaded your work for "${pendingSubmitAssignment.title}" to the Google Drive folder? Confirming will mark this assignment as Submitted.`
            : ''
        }
        confirmLabel="Confirm Submission"
        cancelLabel="Go Back"
        tone="primary"
      />
    </div>
  );
}
