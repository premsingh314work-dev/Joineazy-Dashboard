import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus } from 'lucide-react';
import { getCoursesForUser } from '../api';
import { CourseModal } from '../components/CourseModal';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Course } from '../types';

export function ProfessorCoursesPage() {
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const fetchCourses = useCallback(async () => {
    if (!user) return [];
    const courses = await getCoursesForUser(user.id);
    return courses.filter((course) => course.professorId === user.id);
  }, [user]);

  const { data: courses, loading, error, reload } = useAsyncData(fetchCourses, [
    user?.id,
    dataVersion,
  ]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setIsModalOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setIsModalOpen(true);
  };

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Courses
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create and manage the courses you teach.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
        >
          <Plus className="h-4 w-4" />
          Create course
        </button>
      </div>

      <ErrorBanner error={error} onDismiss={reload} />

      {!error && (!courses || courses.length === 0) ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          <p>You haven&apos;t created any courses yet.</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create course
          </button>
        </div>
      ) : courses && courses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <article
              key={course.id}
              className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--secondary)]/60"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                      {course.code}
                    </span>
                    <Link
                      to={`/professor/courses/${course.id}`}
                      className="mt-2 block truncate text-base font-semibold text-[var(--text-primary)] hover:text-[var(--secondary)] hover:underline"
                    >
                      {course.name}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditModal(course)}
                    aria-label={`Edit ${course.name}`}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>

                {course.description && (
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">{course.description}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
                <span>
                  {course.studentIds.length} student{course.studentIds.length === 1 ? '' : 's'}
                </span>
                <Link
                  to={`/professor/courses/${course.id}`}
                  className="font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                >
                  Open assignments
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <CourseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingCourse={editingCourse}
        onSaved={reload}
      />
    </div>
  );
}
