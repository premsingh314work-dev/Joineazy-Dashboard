import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCoursesForUser,
  getGroupsByCourse,
  getUsers,
} from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../components/AssignmentCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Course } from '../types';
import { getResolvedGroup } from '../utils/groups';

interface StudentCourseSummary {
  course: Course;
  professorName: string;
  assignmentCount: number;
  completedCount: number;
  overdueCount: number;
  nextDeadline: string | null;
}

export function StudentCoursesDashboard() {
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const fetchCourses = useCallback(async (): Promise<StudentCourseSummary[]> => {
    if (!user) return [];
    const [courses, users] = await Promise.all([getCoursesForUser(user.id), getUsers()]);
    const now = Date.now();

    const summaries = await Promise.all(
      courses.map(async (course) => {
        const [assignments, groups] = await Promise.all([
          getAssignmentsByCourse(course.id),
          getGroupsByCourse(course.id),
        ]);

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
          const resolvedGroup =
            assignment.submissionType === 'group'
              ? getResolvedGroup(groups, user.id, course.id, assignment.id)
              : null;
          const ack =
            assignment.submissionType === 'group'
              ? resolvedGroup
                ? acks.find((item) => item.groupId === resolvedGroup.id)
                : undefined
              : acks.find((item) => item.studentId === user.id);

          if (ack?.approvalStatus === 'approved') {
            completedCount += 1;
          } else if (
            ack?.approvalStatus === 'rejected' ||
            (!ack && isAssignmentOverdue(assignment.deadline))
          ) {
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

    return summaries;
  }, [user]);

  const { data: summaries, loading, error, reload } = useAsyncData(fetchCourses, [
    user?.id,
    dataVersion,
  ]);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            My Courses
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Open a course to view assignments, manage your group, and confirm submissions.
          </p>
        </div>
        {summaries && summaries.length > 0 && (
          <span className="text-sm text-[var(--text-secondary)]">
            {summaries.length} course{summaries.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <ErrorBanner error={error} onDismiss={reload} />

      {!error && (!summaries || summaries.length === 0) ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          <p>You are not enrolled in any courses yet.</p>
          <Link
            to="/student/courses"
            className="mt-2 inline-block text-sm font-medium text-[var(--primary)] underline hover:text-[var(--primary-hover)]"
          >
            Browse available courses
          </Link>
        </div>
      ) : summaries && summaries.length > 0 ? (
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
      ) : null}
    </div>
  );
}
