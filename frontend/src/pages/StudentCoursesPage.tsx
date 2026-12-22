import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { enrollInCourse, getAvailableCourses, getCoursesForUser, getUsers } from '../api';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Course, User } from '../types';

interface StudentCoursesData {
  enrolled: Course[];
  available: Course[];
  users: User[];
}

export function StudentCoursesPage() {
  const { user } = useAuth();
  const { dataVersion } = useApp();
  const [joiningCourseId, setJoiningCourseId] = useState<string | null>(null);

  const fetchData = useCallback(async (): Promise<StudentCoursesData> => {
    if (!user) return { enrolled: [], available: [], users: [] };
    const [enrolled, available, users] = await Promise.all([
      getCoursesForUser(user.id),
      getAvailableCourses(),
      getUsers(),
    ]);
    return {
      enrolled: enrolled.filter((course) => course.studentIds.includes(user.id)),
      available,
      users,
    };
  }, [user]);

  const { data, loading, error, reload } = useAsyncData(fetchData, [user?.id, dataVersion]);

  const getProfessorName = (professorId: string) =>
    data?.users.find((u) => u.id === professorId)?.name ?? 'Professor';

  const handleJoin = async (courseId: string) => {
    setJoiningCourseId(courseId);
    try {
      await enrollInCourse(courseId);
      toast.success('Enrolled in course.');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to enroll in course.');
    } finally {
      setJoiningCourseId(null);
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  const enrolled = data?.enrolled ?? [];
  const available = data?.available ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          My Courses
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage your enrolled courses or join new ones.
        </p>
      </div>

      <ErrorBanner error={error} onDismiss={reload} />

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Enrolled</h2>
        {!error && enrolled.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            You are not enrolled in any courses yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {enrolled.map((course) => (
              <Link
                key={course.id}
                to={`/student/courses/${course.id}`}
                className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--secondary)] hover:bg-[var(--background)]/40"
              >
                <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                  {course.code}
                </span>
                <h3 className="mt-2 truncate text-base font-semibold text-[var(--text-primary)]">
                  {course.name}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Professor: {getProfessorName(course.professorId)}
                </p>
                {course.description && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">{course.description}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 border-t border-[var(--border)] pt-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Available to join</h2>
        {!error && available.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            There are no more courses available to join right now.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {available.map((course) => (
              <article
                key={course.id}
                className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--secondary)]/60"
              >
                <div>
                  <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                    {course.code}
                  </span>
                  <h3 className="mt-2 truncate text-base font-semibold text-[var(--text-primary)]">
                    {course.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Professor: {getProfessorName(course.professorId)}
                  </p>
                  {course.description && (
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">{course.description}</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                  <span className="text-xs text-[var(--text-secondary)]">
                    {course.studentIds.length} student{course.studentIds.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    disabled={joiningCourseId === course.id}
                    onClick={() => handleJoin(course.id)}
                    className="inline-flex min-h-10 items-center justify-center rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
                  >
                    {joiningCourseId === course.id ? 'Joining...' : 'Join'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
