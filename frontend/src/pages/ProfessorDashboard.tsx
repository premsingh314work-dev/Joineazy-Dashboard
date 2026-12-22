import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCourseRoster,
  getCoursesForUser,
  getGroupsByCourse,
  reviewAcknowledgement,
} from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../utils/dates';
import { AssignmentStatusDial, type DialSegment } from '../components/AssignmentStatusDial';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Acknowledgement, Assignment, Course } from '../types';

interface ProfessorCourseSummary {
  course: Course;
  assignmentCount: number;
  overdueCount: number;
  nextDeadline: string | null;
}

interface NeedsReviewItem {
  ack: Acknowledgement;
  assignment: Assignment;
  course: Course;
  submitterLabel: string;
}

interface UpcomingDeadlineItem {
  assignment: Assignment;
  course: Course;
}

interface SubmissionCounts {
  submitted: number;
  awaitingApproval: number;
  rejected: number;
  notSubmitted: number;
}

interface ProfessorOverviewData {
  summaries: ProfessorCourseSummary[];
  totalAssignments: number;
  totalEnrolledStudents: number;
  totalGroups: number;
  submissionCounts: SubmissionCounts;
  needsReview: NeedsReviewItem[];
  upcomingDeadlines: UpcomingDeadlineItem[];
}

export function ProfessorDashboard() {
  const { user } = useAuth();
  const { dataVersion } = useApp();
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [dialHighlight, setDialHighlight] = useState<string>('all');

  const fetchOverview = useCallback(async (): Promise<ProfessorOverviewData> => {
    if (!user) {
      return {
        summaries: [],
        totalAssignments: 0,
        totalEnrolledStudents: 0,
        totalGroups: 0,
        submissionCounts: { submitted: 0, awaitingApproval: 0, rejected: 0, notSubmitted: 0 },
        needsReview: [],
        upcomingDeadlines: [],
      };
    }

    const courses = (await getCoursesForUser(user.id)).filter(
      (course) => course.professorId === user.id
    );
    const now = Date.now();

    const uniqueStudentIds = new Set<string>();
    let totalAssignments = 0;
    let totalGroups = 0;
    const submissionCounts: SubmissionCounts = {
      submitted: 0,
      awaitingApproval: 0,
      rejected: 0,
      notSubmitted: 0,
    };
    const needsReview: NeedsReviewItem[] = [];
    const allUpcoming: UpcomingDeadlineItem[] = [];

    const summaries = await Promise.all(
      courses.map(async (course) => {
        course.studentIds.forEach((id) => uniqueStudentIds.add(id));

        const [assignments, groups, roster] = await Promise.all([
          getAssignmentsByCourse(course.id),
          getGroupsByCourse(course.id),
          getCourseRoster(course.id),
        ]);

        totalAssignments += assignments.length;
        totalGroups += groups.length;

        const ackLists = await Promise.all(
          assignments.map((a) => getAcknowledgementsForAssignment(a.id))
        );

        const getUserName = (id: string) =>
          roster.find((s) => s.id === id)?.name ?? 'Unknown student';

        assignments.forEach((assignment, idx) => {
          const acks = ackLists[idx] ?? [];

          if (new Date(assignment.deadline).getTime() > now) {
            allUpcoming.push({ assignment, course });
          }

          if (assignment.submissionType === 'group') {
            for (const group of groups) {
              const ack = acks.find((item) => item.groupId === group.id);
              if (!ack) {
                submissionCounts.notSubmitted += 1;
              } else if (ack.approvalStatus === 'approved') {
                submissionCounts.submitted += 1;
              } else if (ack.approvalStatus === 'pending_approval') {
                submissionCounts.awaitingApproval += 1;
                needsReview.push({
                  ack,
                  assignment,
                  course,
                  submitterLabel: `${group.name} (Group)`,
                });
              } else {
                submissionCounts.rejected += 1;
              }
            }
          } else {
            const target = assignment.assignedTo ?? 'all';
            const assignedStudents =
              target === 'all' ? roster : roster.filter((s) => target.includes(s.id));

            for (const student of assignedStudents) {
              const ack = acks.find((item) => item.studentId === student.id);
              if (!ack) {
                submissionCounts.notSubmitted += 1;
              } else if (ack.approvalStatus === 'approved') {
                submissionCounts.submitted += 1;
              } else if (ack.approvalStatus === 'pending_approval') {
                submissionCounts.awaitingApproval += 1;
                needsReview.push({
                  ack,
                  assignment,
                  course,
                  submitterLabel: getUserName(student.id),
                });
              } else {
                submissionCounts.rejected += 1;
              }
            }
          }
        });

        const upcoming = assignments
          .filter((a) => new Date(a.deadline).getTime() > now)
          .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

        const overdueCount = assignments.filter((a) => isAssignmentOverdue(a.deadline)).length;

        return {
          course,
          assignmentCount: assignments.length,
          overdueCount,
          nextDeadline: upcoming[0]?.deadline ?? null,
        };
      })
    );

    allUpcoming.sort(
      (a, b) =>
        new Date(a.assignment.deadline).getTime() - new Date(b.assignment.deadline).getTime()
    );
    needsReview.sort(
      (a, b) =>
        new Date(b.ack.acknowledgedAt).getTime() - new Date(a.ack.acknowledgedAt).getTime()
    );

    return {
      summaries,
      totalAssignments,
      totalEnrolledStudents: uniqueStudentIds.size,
      totalGroups,
      submissionCounts,
      needsReview,
      upcomingDeadlines: allUpcoming.slice(0, 5),
    };
  }, [user]);

  const { data, loading, error, reload } = useAsyncData(fetchOverview, [
    user?.id,
    dataVersion,
  ]);

  const summaries = data?.summaries ?? [];
  const submissionCounts = useMemo(
    () =>
      data?.submissionCounts ?? {
        submitted: 0,
        awaitingApproval: 0,
        rejected: 0,
        notSubmitted: 0,
      },
    [data?.submissionCounts]
  );
  const totalSubmissionsExpected =
    submissionCounts.submitted +
    submissionCounts.awaitingApproval +
    submissionCounts.rejected +
    submissionCounts.notSubmitted;

  const dialSegments: DialSegment[] = useMemo(
    () => [
      {
        key: 'submitted',
        label: 'Submitted',
        count: submissionCounts.submitted,
        color: 'var(--color-success)',
      },
      {
        key: 'awaiting_approval',
        label: 'Awaiting approval',
        count: submissionCounts.awaitingApproval,
        color: 'var(--color-accent)',
      },
      {
        key: 'rejected',
        label: 'Rejected',
        count: submissionCounts.rejected,
        color: 'var(--color-danger)',
      },
      {
        key: 'not_submitted',
        label: 'Not submitted',
        count: submissionCounts.notSubmitted,
        color: 'var(--color-secondary)',
      },
    ],
    [submissionCounts]
  );

  const handleReview = async (ackId: string, decision: 'approved' | 'rejected') => {
    setReviewingId(ackId);
    try {
      await reviewAcknowledgement(ackId, decision);
      toast.success(
        decision === 'approved' ? 'Late submission accepted.' : 'Late submission rejected.'
      );
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to review submission.');
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            My Courses
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Select a course to manage assignments and review student submissions.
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
        <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
          You are not teaching any courses yet.
        </p>
      ) : summaries.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {summaries.map(({ course, assignmentCount, overdueCount, nextDeadline }) => (
              <Link
                key={course.id}
                to={`/professor/courses/${course.id}`}
                className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--secondary)] hover:bg-[var(--background)]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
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
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
                  <span>
                    {course.studentIds.length} student{course.studentIds.length === 1 ? '' : 's'}
                  </span>
                  <span aria-hidden="true" className="text-[var(--border)]">
                    ·
                  </span>
                  <span>
                    {assignmentCount} assignment{assignmentCount === 1 ? '' : 's'}
                  </span>
                </div>

                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  {nextDeadline
                    ? `Next deadline: ${formatDateTimeDDMMYYYY(nextDeadline)}`
                    : 'No upcoming deadlines'}
                </p>
              </Link>
            ))}
          </div>

          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Overview</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {summaries.length} course{summaries.length === 1 ? '' : 's'} ·{' '}
              {data?.totalAssignments ?? 0} assignment
              {(data?.totalAssignments ?? 0) === 1 ? '' : 's'} ·{' '}
              {data?.totalEnrolledStudents ?? 0} enrolled student
              {(data?.totalEnrolledStudents ?? 0) === 1 ? '' : 's'} · {data?.totalGroups ?? 0}{' '}
              group{(data?.totalGroups ?? 0) === 1 ? '' : 's'}
            </p>

            <div className="mt-5 border-t border-[var(--border)] pt-5">
              <h3 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">
                Submission status across all assignments
              </h3>
              <AssignmentStatusDial
                segments={dialSegments}
                total={totalSubmissionsExpected}
                activeKey={dialHighlight}
                onSelectSegment={(key) =>
                  setDialHighlight((prev) => (prev === key ? 'all' : key))
                }
              />
            </div>

            <div className="mt-6 grid gap-6 border-t border-[var(--border)] pt-5 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
                  Needs review
                </h3>
                {data && data.needsReview.length > 0 ? (
                  <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
                    {data.needsReview.map(({ ack, assignment, course, submitterLabel }) => {
                      const isBusy = reviewingId === ack.id;
                      return (
                        <div key={ack.id} className="space-y-2 p-3.5 text-xs">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-[var(--text-primary)]">
                                {submitterLabel}
                              </p>
                              <Link
                                to={`/professor/courses/${course.id}`}
                                className="mt-0.5 block truncate text-[11px] text-[var(--secondary)] hover:underline"
                              >
                                {course.code} · {assignment.title}
                              </Link>
                              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                                Submitted {formatDateTimeDDMMYYYY(ack.acknowledgedAt)}
                              </p>
                            </div>
                            <span className="shrink-0 rounded bg-[var(--warning-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]">
                              Late - awaiting approval
                            </span>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(ack.id, 'approved')}
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--success)] px-3 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(ack.id, 'rejected')}
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--danger)] px-3 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-md border border-[var(--border)] bg-[var(--background)] p-4 text-xs text-[var(--text-secondary)]">
                    Nothing to review right now.
                  </p>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
                  Upcoming deadlines
                </h3>
                {data && data.upcomingDeadlines.length > 0 ? (
                  <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
                    {data.upcomingDeadlines.map(({ assignment, course }) => (
                      <Link
                        key={assignment.id}
                        to={`/professor/courses/${course.id}`}
                        className="flex flex-col gap-1 px-3.5 py-3 text-xs transition-colors hover:bg-[var(--background)] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {assignment.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {course.code} · {course.name}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] font-medium text-[var(--text-secondary)]">
                          {formatDateTimeDDMMYYYY(assignment.deadline)}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md border border-[var(--border)] bg-[var(--background)] p-4 text-xs text-[var(--text-secondary)]">
                    No upcoming deadlines.
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
