import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getAssignmentsByCourse, getCoursesForUser } from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../components/AssignmentCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Course } from '../types';

interface ProfessorCourseSummary {
  course: Course;
  assignmentCount: number;
  overdueCount: number;
  nextDeadline: string | null;
}

export function ProfessorDashboard() {
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const fetchCourses = useCallback(async (): Promise<ProfessorCourseSummary[]> => {
    if (!user) return [];
    const courses = await getCoursesForUser(user.id);
    const now = Date.now();

    const summaries = await Promise.all(
      courses.map(async (course) => {
        const assignments = await getAssignmentsByCourse(course.id);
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
            Select a course to manage assignments and review student submissions.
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
        <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
          You are not teaching any courses yet.
        </p>
      ) : summaries && summaries.length > 0 ? (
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
      ) : null}
    </div>
  );
}
