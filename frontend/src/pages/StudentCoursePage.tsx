import { useCallback, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import {
  acknowledge,
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCourseRoster,
  getCoursesForUser,
  getGroupsByCourse,
  getUsers,
} from '../api';
import { formatDateTimeDDMMYYYY, isAssignmentOverdue } from '../components/AssignmentCard';
import { CourseGroupsSection } from '../components/CourseGroupsSection';
import { ErrorBanner } from '../components/ErrorBanner';
import { GroupChoiceModal } from '../components/GroupChoiceModal';
import { ListToolbar, type FilterOption } from '../components/ListToolbar';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ProgressBar } from '../components/ProgressBar';
import { SubmissionConfirmModal } from '../components/SubmissionConfirmModal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Acknowledgement, Assignment, Course, Group, User } from '../types';
import { getResolvedGroup } from '../utils/groups';

type StudentAssignmentFilter =
  | 'all'
  | 'pending'
  | 'awaiting_approval'
  | 'overdue'
  | 'submitted';
type SortOrder = 'due-asc' | 'due-desc';

const FILTER_OPTIONS: readonly FilterOption<StudentAssignmentFilter>[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'awaiting_approval', label: 'Awaiting Approval' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'submitted', label: 'Submitted' },
];

type StatusCategory = Exclude<StudentAssignmentFilter, 'all'>;

function getAssignmentCategory(
  assignment: Assignment,
  ack: Acknowledgement | undefined
): StatusCategory {
  if (ack?.approvalStatus === 'approved') return 'submitted';
  if (ack?.approvalStatus === 'pending_approval') return 'awaiting_approval';
  if (ack?.approvalStatus === 'rejected' || isAssignmentOverdue(assignment.deadline)) {
    return 'overdue';
  }
  return 'pending';
}

function getStatusBadge(
  assignment: Assignment,
  ack: Acknowledgement | undefined
): { label: string; classes: string } {
  if (!ack) {
    if (isAssignmentOverdue(assignment.deadline)) {
      return {
        label: 'Overdue',
        classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
      };
    }
    return {
      label: 'Pending',
      classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
    };
  }
  if (ack.approvalStatus === 'pending_approval') {
    return {
      label: 'Awaiting teacher approval',
      classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
    };
  }
  if (ack.approvalStatus === 'rejected') {
    return {
      label: 'Late submission rejected',
      classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
    };
  }
  return {
    label: ack.isLate ? 'Late submission accepted' : 'Submitted',
    classes: 'bg-[var(--success-bg)] text-[var(--success)]',
  };
}

interface StudentCourseData {
  course: Course | null;
  professorName: string;
  assignments: Assignment[];
  groups: Group[];
  roster: User[];
  acknowledgementsByAssignment: Record<string, Acknowledgement[]>;
}

export function StudentCoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<StudentAssignmentFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('due-asc');
  const [pendingSubmitAssignment, setPendingSubmitAssignment] = useState<Assignment | null>(null);
  const [isSubmittingId, setIsSubmittingId] = useState<string | null>(null);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [groupChoiceAssignment, setGroupChoiceAssignment] = useState<Assignment | null>(null);

  const fetchCourseData = useCallback(async (): Promise<StudentCourseData> => {
    if (!user || !courseId) {
      return {
        course: null,
        professorName: 'Professor',
        assignments: [],
        groups: [],
        roster: [],
        acknowledgementsByAssignment: {},
      };
    }
    const courses = await getCoursesForUser(user.id);
    const course = courses.find((c) => c.id === courseId && c.studentIds.includes(user.id)) ?? null;
    if (!course) {
      return {
        course: null,
        professorName: 'Professor',
        assignments: [],
        groups: [],
        roster: [],
        acknowledgementsByAssignment: {},
      };
    }

    const [assignments, groups, roster, users] = await Promise.all([
      getAssignmentsByCourse(course.id),
      getGroupsByCourse(course.id),
      getCourseRoster(course.id),
      getUsers(),
    ]);
    const professor = users.find((u) => u.id === course.professorId);

    const ackEntries = await Promise.all(
      assignments.map(async (assignment) => {
        const acks = await getAcknowledgementsForAssignment(assignment.id);
        return [assignment.id, acks] as const;
      })
    );

    return {
      course,
      professorName: professor?.name ?? 'Professor',
      assignments,
      groups,
      roster,
      acknowledgementsByAssignment: Object.fromEntries(ackEntries),
    };
  }, [user, courseId]);

  const { data, loading, error, reload } = useAsyncData(fetchCourseData, [
    user?.id,
    courseId,
    dataVersion,
  ]);

  const getUserName = useCallback(
    (userId: string) =>
      (data?.roster ?? []).find((student) => student.id === userId)?.name ?? 'Group leader',
    [data?.roster]
  );

  const getResolvedGroupForAssignment = useCallback(
    (assignment: Assignment): Group | null => {
      if (!user || !courseId) return null;
      return getResolvedGroup(data?.groups ?? [], user.id, courseId, assignment.id);
    },
    [user, courseId, data?.groups]
  );

  const findAcknowledgement = useCallback(
    (assignment: Assignment): Acknowledgement | undefined => {
      if (!user) return undefined;
      const acks = data?.acknowledgementsByAssignment[assignment.id] ?? [];
      if (assignment.submissionType === 'group') {
        const resolved = getResolvedGroupForAssignment(assignment);
        return resolved ? acks.find((ack) => ack.groupId === resolved.id) : undefined;
      }
      return acks.find((ack) => ack.studentId === user.id);
    },
    [user, data?.acknowledgementsByAssignment, getResolvedGroupForAssignment]
  );

  const visibleAssignments = useMemo(() => {
    if (!user) return [];
    const assignments = data?.assignments ?? [];
    return assignments.filter((assignment) => {
      if (assignment.submissionType === 'group') return true;
      const target = assignment.assignedTo ?? 'all';
      return target === 'all' || target.includes(user.id);
    });
  }, [user, data?.assignments]);

  const approvedCount = useMemo(() => {
    return visibleAssignments.filter((a) => findAcknowledgement(a)?.approvalStatus === 'approved')
      .length;
  }, [visibleAssignments, findAcknowledgement]);

  const filteredAssignments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return visibleAssignments
      .filter((assignment) => {
        const ack = findAcknowledgement(assignment);
        if (filter !== 'all' && getAssignmentCategory(assignment, ack) !== filter) {
          return false;
        }
        if (query && !assignment.title.toLowerCase().includes(query)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.deadline).getTime();
        const timeB = new Date(b.deadline).getTime();
        return sortOrder === 'due-asc' ? timeA - timeB : timeB - timeA;
      });
  }, [visibleAssignments, findAcknowledgement, filter, searchQuery, sortOrder]);

  const handleConfirmSubmit = async (assignmentId: string, submittedFileUrl?: string) => {
    if (!user) return;
    setIsSubmittingId(assignmentId);
    try {
      const created = await acknowledge(assignmentId, user.id, submittedFileUrl);
      toast.success(
        created.isLate
          ? 'Late submission recorded and awaiting teacher approval.'
          : 'Submission confirmed.'
      );
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to confirm submission.');
    } finally {
      setIsSubmittingId(null);
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  if (!error && !data?.course) {
    return <Navigate to="/student" replace />;
  }

  const course = data?.course;
  const totalAssignments = visibleAssignments.length;

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onDismiss={reload} />

      {course && (
        <>
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <Link
              to="/student"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to courses
            </Link>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                  {course.code}
                </span>
                <h1 className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                  {course.name}
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Professor: {data?.professorName ?? 'Professor'}
                </p>
              </div>
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {approvedCount} of {totalAssignments} submitted
              </span>
            </div>

            <div className="mt-4">
              <ProgressBar
                value={approvedCount}
                max={totalAssignments}
                label="Course completion"
                size="md"
              />
            </div>
          </section>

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
                {totalAssignments === 0
                  ? 'No assignments in this course yet.'
                  : 'No assignments match your search or filter.'}
              </p>
              {totalAssignments > 0 && (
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
                const ack = findAcknowledgement(assignment);
                const resolvedGroup =
                  assignment.submissionType === 'group'
                    ? getResolvedGroupForAssignment(assignment)
                    : null;
                const overdue = isAssignmentOverdue(assignment.deadline);
                const isOverdueUnsubmitted = !ack && overdue;
                const badge = getStatusBadge(assignment, ack);

                return (
                  <article
                    key={assignment.id}
                    className={`rounded-lg border bg-[var(--surface)] p-5 transition-colors ${
                      isOverdueUnsubmitted || ack?.approvalStatus === 'rejected'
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
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {assignment.description}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
                          <span
                            className={
                              isOverdueUnsubmitted ? 'font-medium text-[var(--danger)]' : ''
                            }
                          >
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

                        {assignment.submissionType === 'group' && resolvedGroup && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <span className="font-medium text-[var(--text-primary)]">
                              Group: {resolvedGroup.name}
                            </span>
                            <span className="rounded bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                              {resolvedGroup.scope === 'assignment'
                                ? 'This assignment only'
                                : 'Reusable group'}
                            </span>
                            <span>Leader: {getUserName(resolvedGroup.leaderId)}</span>
                            {resolvedGroup.scope === 'course' && !ack && (
                              <button
                                type="button"
                                onClick={() => setGroupChoiceAssignment(assignment)}
                                className="font-medium text-[var(--secondary)] underline hover:text-[var(--primary)]"
                              >
                                Use a different group for this assignment
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 sm:max-w-xs sm:text-right">
                        {ack ? (
                          <div className="space-y-1.5">
                            <div className={`rounded-md px-3 py-2 text-xs font-medium ${badge.classes}`}>
                              <p>{badge.label}</p>
                              <p className="mt-0.5 text-[11px] opacity-85">
                                {assignment.submissionType === 'group'
                                  ? `Acknowledged by ${getUserName(ack.acknowledgedBy)} on ${formatDateTimeDDMMYYYY(ack.acknowledgedAt)}`
                                  : `Acknowledged on ${formatDateTimeDDMMYYYY(ack.acknowledgedAt)}`}
                              </p>
                            </div>
                            {ack.submittedFileUrl && (
                              <a
                                href={ack.submittedFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Your submitted file
                              </a>
                            )}
                          </div>
                        ) : assignment.submissionType === 'group' ? (
                          !resolvedGroup ? (
                            <div className="space-y-2 rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-left text-xs text-[var(--text-secondary)]">
                              <p>
                                You are not part of any group. Create or join one to submit this
                                assignment.
                              </p>
                              <button
                                type="button"
                                onClick={() => setGroupChoiceAssignment(assignment)}
                                className="inline-flex min-h-10 items-center justify-center rounded-md bg-[var(--primary)] px-3 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
                              >
                                Create or join a group
                              </button>
                            </div>
                          ) : resolvedGroup.leaderId === user?.id ? (
                            <button
                              type="button"
                              disabled={isSubmittingId === assignment.id}
                              onClick={() => setPendingSubmitAssignment(assignment)}
                              className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60 sm:w-auto"
                            >
                              Yes, I have submitted
                            </button>
                          ) : (
                            <p className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                              Only the group leader ({getUserName(resolvedGroup.leaderId)}) can
                              acknowledge this assignment.
                            </p>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={isSubmittingId === assignment.id}
                            onClick={() => setPendingSubmitAssignment(assignment)}
                            className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60 sm:w-auto"
                          >
                            Yes, I have submitted
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <SubmissionConfirmModal
            assignment={pendingSubmitAssignment}
            onClose={() => setPendingSubmitAssignment(null)}
            onConfirm={handleConfirmSubmit}
          />

          {user && (
            <GroupChoiceModal
              assignment={groupChoiceAssignment}
              courseId={course.id}
              currentUserId={user.id}
              groups={data?.groups ?? []}
              roster={data?.roster ?? []}
              onClose={() => setGroupChoiceAssignment(null)}
              onUpdated={reload}
            />
          )}

          {user && (
            <CourseGroupsSection
              courseId={course.id}
              currentUserId={user.id}
              groups={data?.groups ?? []}
              roster={data?.roster ?? []}
              onGroupUpdated={reload}
              isCreateModalOpen={isCreateGroupOpen}
              onOpenCreateModal={() => setIsCreateGroupOpen(true)}
              onCloseCreateModal={() => setIsCreateGroupOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
