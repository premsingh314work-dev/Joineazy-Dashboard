import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCoursesForUser,
  getGroupsByCourse,
  getUsers,
} from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../utils/dates';
import { AssignmentStatusDial, type DialSegment } from '../components/AssignmentStatusDial';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Acknowledgement, Assignment, Course } from '../types';

type DialStatusKey = 'submitted' | 'pending' | 'awaiting_approval' | 'overdue';
type StatusFilter = 'all' | DialStatusKey;

interface StudentCourseSummary {
  course: Course;
  professorName: string;
  assignmentCount: number;
  completedCount: number;
  overdueCount: number;
  nextDeadline: string | null;
}

interface StudentAssignmentOverview {
  course: Course;
  assignment: Assignment;
  ack: Acknowledgement | undefined;
  status: DialStatusKey;
}

interface StudentDashboardData {
  summaries: StudentCourseSummary[];
  items: StudentAssignmentOverview[];
}

const STATUS_BADGES: Record<DialStatusKey, { label: string; classes: string }> = {
  submitted: {
    label: 'Submitted',
    classes: 'bg-[var(--success-bg)] text-[var(--success)]',
  },
  pending: {
    label: 'Pending',
    classes: 'bg-[var(--soft-blue)] text-[var(--primary)]',
  },
  awaiting_approval: {
    label: 'Awaiting teacher approval',
    classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
  },
  overdue: {
    label: 'Overdue',
    classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
  },
};

function getStudentStatus(
  assignment: Assignment,
  ack: Acknowledgement | undefined
): DialStatusKey {
  if (ack?.approvalStatus === 'approved') return 'submitted';
  if (ack?.approvalStatus === 'pending_approval') return 'awaiting_approval';
  if (ack?.approvalStatus === 'rejected' || isAssignmentOverdue(assignment.deadline)) {
    return 'overdue';
  }
  return 'pending';
}

export function StudentCoursesDashboard() {
  const { user } = useAuth();
  const { dataVersion } = useApp();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const fetchDashboard = useCallback(async (): Promise<StudentDashboardData> => {
    if (!user) return { summaries: [], items: [] };
    const [courses, users] = await Promise.all([getCoursesForUser(user.id), getUsers()]);
    const now = Date.now();

    const enrolled = courses.filter((course) => course.studentIds.includes(user.id));
    const allItems: StudentAssignmentOverview[] = [];

    const summaries = await Promise.all(
      enrolled.map(async (course) => {
        const [assignments, groups] = await Promise.all([
          getAssignmentsByCourse(course.id),
          getGroupsByCourse(course.id),
        ]);

        const studentGroup = groups.find((g) => g.memberIds.includes(user.id)) ?? null;
        const visibleAssignments = assignments.filter((assignment) => {
          if (assignment.submissionType === 'group') return true;
          const target = assignment.assignedTo ?? 'all';
          return target === 'all' || target.includes(user.id);
        });
        const ackLists = await Promise.all(
          visibleAssignments.map((a) => getAcknowledgementsForAssignment(a.id))
        );

        let completedCount = 0;
        let overdueCount = 0;
        visibleAssignments.forEach((assignment, index) => {
          const acks = ackLists[index] ?? [];
          const ack =
            assignment.submissionType === 'group'
              ? studentGroup
                ? acks.find((item) => item.groupId === studentGroup.id)
                : undefined
              : acks.find((item) => item.studentId === user.id);

          const status = getStudentStatus(assignment, ack);
          allItems.push({ course, assignment, ack, status });

          if (status === 'submitted') {
            completedCount += 1;
          } else if (status === 'overdue') {
            overdueCount += 1;
          }
        });

        const upcoming = visibleAssignments
          .filter((a) => new Date(a.deadline).getTime() > now)
          .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

        const professor = users.find((u) => u.id === course.professorId);

        return {
          course,
          professorName: professor?.name ?? 'Professor',
          assignmentCount: visibleAssignments.length,
          completedCount,
          overdueCount,
          nextDeadline: upcoming[0]?.deadline ?? null,
        };
      })
    );

    allItems.sort(
      (a, b) =>
        new Date(a.assignment.deadline).getTime() - new Date(b.assignment.deadline).getTime()
    );

    return { summaries, items: allItems };
  }, [user]);

  const { data, loading, error, reload } = useAsyncData(fetchDashboard, [
    user?.id,
    dataVersion,
  ]);

  const summaries = data?.summaries ?? [];
  const items = useMemo(() => data?.items ?? [], [data?.items]);

  const counts = useMemo(() => {
    let submitted = 0;
    let pending = 0;
    let awaitingApproval = 0;
    let overdue = 0;
    for (const item of items) {
      if (item.status === 'submitted') submitted += 1;
      else if (item.status === 'awaiting_approval') awaitingApproval += 1;
      else if (item.status === 'overdue') overdue += 1;
      else pending += 1;
    }
    return {
      total: items.length,
      submitted,
      pending,
      awaitingApproval,
      overdue,
    };
  }, [items]);

  const dialSegments: DialSegment[] = useMemo(
    () => [
      { key: 'submitted', label: 'Submitted', count: counts.submitted, color: 'var(--color-success)' },
      { key: 'pending', label: 'Pending', count: counts.pending, color: 'var(--color-secondary)' },
      {
        key: 'awaiting_approval',
        label: 'Awaiting teacher approval',
        count: counts.awaitingApproval,
        color: 'var(--color-accent)',
      },
      { key: 'overdue', label: 'Overdue', count: counts.overdue, color: 'var(--color-danger)' },
    ],
    [counts]
  );

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items;
    return items.filter((item) => item.status === statusFilter);
  }, [items, statusFilter]);

  const handleDialSelect = (key: string) => {
    const next = key as StatusFilter;
    setStatusFilter((prev) => (prev === next ? 'all' : next));
  };

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Your courses
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Open a course to view assignments, manage your group, and confirm submissions.
          </p>
        </div>
        {summaries.length > 0 && (
          <span className="text-sm text-[var(--text-secondary)]">
            {summaries.length} course{summaries.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <ErrorBanner error={error} onDismiss={reload} />

      {!error && summaries.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          <p>You are not enrolled in any courses yet.</p>
          <Link
            to="/student/courses"
            className="mt-2 inline-block text-sm font-medium text-[var(--primary)] underline hover:text-[var(--primary-hover)]"
          >
            Browse available courses
          </Link>
        </div>
      ) : summaries.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {summaries.map(
              ({
                course,
                professorName,
                assignmentCount,
                completedCount,
                overdueCount,
                nextDeadline,
              }) => (
                <Link
                  key={course.id}
                  to={`/student/courses/${course.id}`}
                  className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--secondary)] hover:bg-[var(--background)]/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                      {course.code}
                    </span>
                    {overdueCount > 0 && (
                      <span className="rounded bg-[var(--danger-bg)] px-2 py-0.5 text-xs font-medium text-[var(--danger)]">
                        {overdueCount} overdue
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 truncate text-base font-semibold text-[var(--text-primary)]">
                    {course.name}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Professor: {professorName}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
                    <span>
                      {assignmentCount} assignment{assignmentCount === 1 ? '' : 's'}
                    </span>
                    <span aria-hidden="true" className="text-[var(--border)]">
                      ·
                    </span>
                    <span>
                      {completedCount} of {assignmentCount} completed
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    {nextDeadline
                      ? `Next deadline: ${formatDateTimeDDMMYYYY(nextDeadline)}`
                      : 'No upcoming deadlines'}
                  </p>
                </Link>
              )
            )}
          </div>

          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Overall progress
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Select a segment or label to filter assignments across all courses.
                </p>
              </div>
              {statusFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="text-xs font-medium text-[var(--secondary)] underline hover:text-[var(--primary)]"
                >
                  Reset filter
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border)] pb-4 text-xs text-[var(--text-secondary)]">
              <span>
                Assignments:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">{counts.total}</strong>
              </span>
              <span aria-hidden="true" className="text-[var(--border)]">
                |
              </span>
              <span>
                Submitted:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {counts.submitted}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[var(--border)]">
                |
              </span>
              <span>
                Overdue:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {counts.overdue}
                </strong>
              </span>
            </div>

            <div className="mt-5">
              <AssignmentStatusDial
                segments={dialSegments}
                total={counts.total}
                activeKey={statusFilter}
                onSelectSegment={handleDialSelect}
              />
            </div>

            <div className="mt-6 space-y-3 border-t border-[var(--border)] pt-5">
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                Progress by course
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {summaries.map(({ course, completedCount, assignmentCount }) => (
                  <ProgressBar
                    key={course.id}
                    value={completedCount}
                    max={assignmentCount}
                    label={`${course.code} · ${course.name} (${completedCount}/${assignmentCount})`}
                    size="sm"
                  />
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  {statusFilter === 'all'
                    ? 'All assignments'
                    : `${STATUS_BADGES[statusFilter].label} assignments`}
                </h3>
                <span className="text-xs text-[var(--text-secondary)]">
                  {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
                </span>
              </div>

              {filteredItems.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  {items.length === 0
                    ? 'No assignments yet.'
                    : 'No assignments match the selected status.'}
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
                  {filteredItems.map(({ course, assignment, status }) => {
                    const badge = STATUS_BADGES[status];
                    return (
                      <Link
                        key={assignment.id}
                        to={`/student/courses/${course.id}`}
                        className="flex flex-col gap-2 px-4 py-3 text-xs transition-colors hover:bg-[var(--background)] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {assignment.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {course.code} · {course.name} · Due{' '}
                            {formatDateTimeDDMMYYYY(assignment.deadline)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 self-start rounded px-2 py-0.5 text-[11px] font-medium sm:self-auto ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
