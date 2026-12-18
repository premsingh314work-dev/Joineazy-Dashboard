import { useMemo, useState } from 'react';
import { ArrowUpDown, BookOpenCheck, CheckCircle2, Clock, Search, AlertCircle } from 'lucide-react';
import { AssignmentCard, isAssignmentOverdue } from '../components/AssignmentCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';

type StatusFilter = 'all' | 'pending' | 'submitted' | 'overdue';
type SortOrder = 'due-asc' | 'due-desc';

export function StudentDashboard() {
  const { currentUser, assignments, isLoading, error, clearError, isSubmittedBy, markSubmitted } =
    useApp();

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
      const isSub = isSubmittedBy(asgn.id, currentUser.id);
      if (isSub) {
        submitted += 1;
      } else if (isAssignmentOverdue(asgn.dueDate)) {
        overdue += 1;
      } else {
        pending += 1;
      }
    }
    return { total: myAssignments.length, submitted, pending, overdue };
  }, [myAssignments, currentUser, isSubmittedBy]);

  const filteredAssignments = useMemo(() => {
    if (!currentUser) return [];
    const q = searchQuery.trim().toLowerCase();

    return myAssignments
      .filter((asgn) => {
        const isSub = isSubmittedBy(asgn.id, currentUser.id);
        const isOver = !isSub && isAssignmentOverdue(asgn.dueDate);

        if (statusFilter === 'submitted' && !isSub) return false;
        if (statusFilter === 'pending' && (isSub || isOver)) return false;
        if (statusFilter === 'overdue' && !isOver) return false;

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
  }, [myAssignments, currentUser, isSubmittedBy, statusFilter, searchQuery, sortOrder]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Overall Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
              My Assignments
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Track your deadlines, open Drive folders, and confirm submissions.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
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
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Submitted
            </div>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {stats.submitted}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Pending
            </div>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{stats.pending}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
              Overdue
            </div>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{stats.overdue}</p>
          </div>
        </div>
      </section>

      {/* Search, Filter & Sort */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assignments..."
            aria-label="Search assignments"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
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
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {status}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder === 'due-asc' ? 'Due Soonest' : 'Due Latest'}
          </button>
        </div>
      </section>

      {/* Assignments List */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No assignments match your current filter.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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

      {/* Two-step Final Confirmation Dialog */}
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
            ? `Are you sure you have uploaded your work for "${pendingSubmitAssignment.title}" to the Google Drive folder? Confirming will mark this assignment as Submitted.`
            : ''
        }
        confirmLabel="Confirm Submission"
        cancelLabel="Go Back"
        tone="primary"
      />
    </div>
  );
}
