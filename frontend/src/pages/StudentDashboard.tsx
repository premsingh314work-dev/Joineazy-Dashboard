import { useMemo, useState } from 'react';
import { AssignmentCard, isAssignmentOverdue } from '../components/AssignmentCard';
import { AssignmentStatusDial, type DialSegment } from '../components/AssignmentStatusDial';
import { ErrorBanner } from '../components/ErrorBanner';
import { ListToolbar, type FilterOption } from '../components/ListToolbar';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ProgressBar } from '../components/ProgressBar';
import { SubmissionConfirmModal } from '../components/SubmissionConfirmModal';
import { useApp } from '../context/AppContext';
import type { Assignment, SubmissionRecord } from '../types';

type AssignmentStatusCategory = 'submitted' | 'pending' | 'awaiting_approval' | 'overdue';
type StatusFilter = 'all' | AssignmentStatusCategory;
type SortOrder = 'due-asc' | 'due-desc';

const STUDENT_FILTER_OPTIONS: readonly FilterOption<StatusFilter>[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'awaiting_approval', label: 'Awaiting Approval' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'submitted', label: 'Submitted' },
];

function getAssignmentStatusCategory(
  assignment: Assignment,
  record: SubmissionRecord | null
): AssignmentStatusCategory {
  if (record?.approvalStatus === 'approved') return 'submitted';
  if (record?.approvalStatus === 'pending_approval') return 'awaiting_approval';
  if (record?.approvalStatus === 'rejected' || isAssignmentOverdue(assignment.deadline)) {
    return 'overdue';
  }
  return 'pending';
}

export function StudentDashboard() {
  const {
    currentUser,
    assignments,
    isLoading,
    error,
    clearError,
    getSubmissionRecord,
    markSubmitted,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('due-asc');
  const [pendingSubmitAssignment, setPendingSubmitAssignment] = useState<Assignment | null>(null);

  const myAssignments = useMemo(() => {
    if (!currentUser) return [];
    return assignments.filter(
      (assignment) =>
        assignment.assignedTo === 'all' ||
        (Array.isArray(assignment.assignedTo) && assignment.assignedTo.includes(currentUser.id))
    );
  }, [assignments, currentUser]);

  const stats = useMemo(() => {
    if (!currentUser) {
      return { total: 0, submitted: 0, pending: 0, awaitingApproval: 0, overdue: 0 };
    }
    let submitted = 0;
    let pending = 0;
    let awaitingApproval = 0;
    let overdue = 0;

    for (const assignment of myAssignments) {
      const category = getAssignmentStatusCategory(
        assignment,
        getSubmissionRecord(assignment.id, currentUser.id)
      );
      if (category === 'submitted') submitted += 1;
      else if (category === 'awaiting_approval') awaitingApproval += 1;
      else if (category === 'overdue') overdue += 1;
      else pending += 1;
    }

    return { total: myAssignments.length, submitted, pending, awaitingApproval, overdue };
  }, [myAssignments, currentUser, getSubmissionRecord]);

  const dialSegments: DialSegment[] = useMemo(
    () => [
      {
        key: 'submitted',
        label: 'Submitted',
        count: stats.submitted,
        color: 'var(--color-success)',
      },
      {
        key: 'pending',
        label: 'Pending',
        count: stats.pending,
        color: 'var(--color-secondary)',
      },
      {
        key: 'awaiting_approval',
        label: 'Awaiting Teacher Approval',
        count: stats.awaitingApproval,
        color: 'var(--color-accent)',
      },
      {
        key: 'overdue',
        label: 'Overdue',
        count: stats.overdue,
        color: 'var(--color-danger)',
      },
    ],
    [stats]
  );

  const handleDialSelect = (key: string) => {
    const next = key as StatusFilter;
    setStatusFilter((prev) => (prev === next ? 'all' : next));
  };

  const filteredAssignments = useMemo(() => {
    if (!currentUser) return [];
    const query = searchQuery.trim().toLowerCase();

    return myAssignments
      .filter((assignment) => {
        if (statusFilter !== 'all') {
          const category = getAssignmentStatusCategory(
            assignment,
            getSubmissionRecord(assignment.id, currentUser.id)
          );
          if (category !== statusFilter) return false;
        }

        if (query) {
          const matchesTitle = assignment.title.toLowerCase().includes(query);
          const matchesDesc = assignment.description.toLowerCase().includes(query);
          if (!matchesTitle && !matchesDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.deadline).getTime();
        const timeB = new Date(b.deadline).getTime();
        return sortOrder === 'due-asc' ? timeA - timeB : timeB - timeA;
      });
  }, [myAssignments, currentUser, getSubmissionRecord, statusFilter, searchQuery, sortOrder]);

  if (isLoading) {
    return <LoadingSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onDismiss={clearError} />

      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              My Assignments
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Check due dates, open Drive folders, and confirm when you&apos;ve uploaded your work.
            </p>
          </div>
          <span className="text-sm font-medium text-[var(--text-primary)]">
            {stats.submitted} of {stats.total} submitted
          </span>
        </div>

        <div className="mt-5">
          <ProgressBar
            value={stats.submitted}
            max={stats.total}
            label="Overall completion"
            size="md"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
          <span>
            Submitted:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">{stats.submitted}</strong>
          </span>
          <span aria-hidden="true" className="text-[var(--border)]">
            |
          </span>
          <span>
            Pending:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {stats.pending + stats.awaitingApproval}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[var(--border)]">
            |
          </span>
          <span>
            Overdue:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">{stats.overdue}</strong>
          </span>
        </div>

        <div className="mt-6 border-t border-[var(--border)] pt-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Assignment Status Dial
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Select a segment or label to filter the list.
              </p>
            </div>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="text-xs font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
              >
                Reset filter
              </button>
            )}
          </div>

          <AssignmentStatusDial
            segments={dialSegments}
            total={stats.total}
            activeKey={statusFilter}
            onSelectSegment={handleDialSelect}
          />
        </div>
      </section>

      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search assignments..."
        searchAriaLabel="Search assignments"
        filterOptions={STUDENT_FILTER_OPTIONS}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        sortOrder={sortOrder}
        onToggleSort={() => setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))}
      />

      {filteredAssignments.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
          {myAssignments.length === 0
            ? 'No assignments have been assigned to you yet.'
            : 'No assignments match the current search or filter.'}
        </p>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              role="student"
              onRequestSubmit={(selected) => setPendingSubmitAssignment(selected)}
            />
          ))}
        </div>
      )}

      <SubmissionConfirmModal
        assignment={pendingSubmitAssignment}
        onClose={() => setPendingSubmitAssignment(null)}
        onConfirm={(assignmentId, submittedFileUrl) => {
          markSubmitted(assignmentId, submittedFileUrl);
        }}
      />
    </div>
  );
}
