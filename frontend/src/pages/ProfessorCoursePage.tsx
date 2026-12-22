import { useCallback, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Pencil, Plus } from 'lucide-react';
import {
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCourseRoster,
  getCoursesForUser,
  getGroupsByCourse,
} from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../components/AssignmentCard';
import { AssignmentTrackingPanel } from '../components/AssignmentTrackingPanel';
import { CourseAssignmentModal } from '../components/CourseAssignmentModal';
import { ErrorBanner } from '../components/ErrorBanner';
import { ListToolbar, type FilterOption } from '../components/ListToolbar';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Acknowledgement, Assignment, Course, Group, User } from '../types';
import { getAssignmentGroupsWithEffectiveMembers } from '../utils/groups';

type CourseAssignmentFilter = 'all' | 'active' | 'overdue';
type SortOrder = 'due-asc' | 'due-desc';

const FILTER_OPTIONS: readonly FilterOption<CourseAssignmentFilter>[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'overdue', label: 'Overdue' },
];

interface CoursePageData {
  course: Course | null;
  assignments: Assignment[];
  roster: User[];
  groups: Group[];
  acknowledgementsByAssignment: Record<string, Acknowledgement[]>;
}

export function ProfessorCoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<CourseAssignmentFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('due-asc');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);

  const fetchCourseData = useCallback(async (): Promise<CoursePageData> => {
    if (!user || !courseId) {
      return {
        course: null,
        assignments: [],
        roster: [],
        groups: [],
        acknowledgementsByAssignment: {},
      };
    }
    const courses = await getCoursesForUser(user.id);
    const course = courses.find((c) => c.id === courseId && c.professorId === user.id) ?? null;
    if (!course) {
      return {
        course: null,
        assignments: [],
        roster: [],
        groups: [],
        acknowledgementsByAssignment: {},
      };
    }

    const [assignments, roster, groups] = await Promise.all([
      getAssignmentsByCourse(course.id),
      getCourseRoster(course.id),
      getGroupsByCourse(course.id),
    ]);

    const ackEntries = await Promise.all(
      assignments.map(async (assignment) => {
        const acks = await getAcknowledgementsForAssignment(assignment.id);
        return [assignment.id, acks] as const;
      })
    );

    return {
      course,
      assignments,
      roster,
      groups,
      acknowledgementsByAssignment: Object.fromEntries(ackEntries),
    };
  }, [user, courseId]);

  const { data, loading, error, reload } = useAsyncData(fetchCourseData, [
    user?.id,
    courseId,
    dataVersion,
  ]);

  const filteredAssignments = useMemo(() => {
    const list = data?.assignments ?? [];
    const query = searchQuery.trim().toLowerCase();

    return list
      .filter((assignment) => {
        const overdue = isAssignmentOverdue(assignment.deadline);
        if (filter === 'active' && overdue) return false;
        if (filter === 'overdue' && !overdue) return false;
        if (query && !assignment.title.toLowerCase().includes(query)) return false;
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.deadline).getTime();
        const timeB = new Date(b.deadline).getTime();
        return sortOrder === 'due-asc' ? timeA - timeB : timeB - timeA;
      });
  }, [data?.assignments, filter, searchQuery, sortOrder]);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  if (!error && !data?.course) {
    return <Navigate to="/professor" replace />;
  }

  const course = data?.course;
  const roster = data?.roster ?? [];
  const groups = data?.groups ?? [];
  const acknowledgementsByAssignment = data?.acknowledgementsByAssignment ?? {};

  const openCreateModal = () => {
    setEditingAssignment(null);
    setIsModalOpen(true);
  };

  const openEditModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onDismiss={reload} />

      {course && (
        <>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <Link
              to="/professor"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to courses
            </Link>

            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                  {course.code}
                </span>
                <h1 className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                  {course.name}
                </h1>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
              >
                <Plus className="h-4 w-4" />
                Create assignment
              </button>
            </div>
          </div>

          <ListToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by title..."
            searchAriaLabel="Search assignments by title"
            filterOptions={FILTER_OPTIONS}
            activeFilter={filter}
            onFilterChange={setFilter}
            sortOrder={sortOrder}
            onToggleSort={() =>
              setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))
            }
          />

          {filteredAssignments.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              <p>
                {data.assignments.length === 0
                  ? 'No assignments yet.'
                  : 'No assignments match your search or filter.'}
              </p>
              {data.assignments.length === 0 ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-2 text-sm font-medium text-[var(--primary)] underline hover:text-[var(--primary-hover)]"
                >
                  Create assignment
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilter('all');
                  }}
                  className="mt-2 text-sm font-medium text-[var(--secondary)] underline hover:text-[var(--primary)]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAssignments.map((assignment) => {
                const overdue = isAssignmentOverdue(assignment.deadline);
                const acks = acknowledgementsByAssignment[assignment.id] ?? [];
                const assignedTo = assignment.assignedTo ?? 'all';
                const assignedRoster =
                  assignedTo === 'all'
                    ? roster
                    : roster.filter((student) => assignedTo.includes(student.id));
                const effectiveGroups =
                  assignment.submissionType === 'group'
                    ? getAssignmentGroupsWithEffectiveMembers(groups, course.id, assignment.id)
                    : [];
                const expectedCount =
                  assignment.submissionType === 'group'
                    ? effectiveGroups.length
                    : assignedRoster.length;
                const approvedCount =
                  assignment.submissionType === 'group'
                    ? effectiveGroups.filter(({ group }) =>
                        acks.some(
                          (ack) => ack.groupId === group.id && ack.approvalStatus === 'approved'
                        )
                      ).length
                    : assignedRoster.filter((student) =>
                        acks.some(
                          (ack) => ack.studentId === student.id && ack.approvalStatus === 'approved'
                        )
                      ).length;
                const hasUnsubmittedOverdue =
                  overdue && (expectedCount === 0 || approvedCount < expectedCount);

                return (
                  <article
                    key={assignment.id}
                    className={`rounded-lg border bg-[var(--surface)] p-5 transition-colors ${
                      hasUnsubmittedOverdue
                        ? 'border-[var(--danger)]'
                        : 'border-[var(--border)] hover:border-[var(--secondary)]/60'
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-[var(--text-primary)]">
                            {assignment.title}
                          </h2>
                          <span className="rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                            {assignment.submissionType === 'group' ? 'Group' : 'Individual'}
                          </span>
                          {overdue && (
                            <span className="rounded bg-[var(--danger-bg)] px-2 py-0.5 text-xs font-medium text-[var(--danger)]">
                              Overdue
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {assignment.description}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
                          <span className={overdue ? 'font-medium text-[var(--danger)]' : ''}>
                            Due {formatDateTimeDDMMYYYY(assignment.deadline)}
                          </span>
                          <a
                            href={assignment.oneDriveLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            OneDrive folder
                          </a>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(assignment)}
                        aria-label={`Edit ${assignment.title}`}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>

                    <AssignmentTrackingPanel
                      assignment={assignment}
                      roster={roster}
                      groups={groups}
                      acknowledgements={acknowledgementsByAssignment[assignment.id] ?? []}
                      onReviewed={reload}
                    />
                  </article>
                );
              })}
            </div>
          )}

          <CourseAssignmentModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            courseId={course.id}
            roster={roster}
            editingAssignment={editingAssignment}
            hasAcknowledgements={
              editingAssignment
                ? (acknowledgementsByAssignment[editingAssignment.id]?.length ?? 0) > 0
                : false
            }
            acknowledgedStudentIds={
              editingAssignment
                ? (acknowledgementsByAssignment[editingAssignment.id] ?? [])
                    .map((ack) => ack.studentId)
                    .filter((id): id is string => Boolean(id))
                : []
            }
            onSaved={reload}
          />
        </>
      )}
    </div>
  );
}
