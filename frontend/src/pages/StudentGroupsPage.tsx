import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  deleteGroup,
  getAcknowledgementsForAssignment,
  getAssignmentsByCourse,
  getCoursesForUser,
  getGroupsByCourse,
  getUsers,
  joinGroup,
  leaveGroup,
} from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CreateGroupModal } from '../components/CreateGroupModal';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import type { Course, Group, User } from '../types';

interface CourseGroupsEntry {
  course: Course;
  groups: Group[];
  acknowledgedGroupIds: Set<string>;
}

interface StudentGroupsData {
  entries: CourseGroupsEntry[];
  users: User[];
}

interface PendingAction {
  type: 'leave' | 'delete';
  group: Group;
}

export function StudentGroupsPage() {
  const { user } = useAuth();
  const { dataVersion } = useApp();

  const [createForCourseId, setCreateForCourseId] = useState<string | null>(null);
  const [joiningGroupId, setJoiningGroupId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const fetchData = useCallback(async (): Promise<StudentGroupsData> => {
    if (!user) return { entries: [], users: [] };
    const [courses, users] = await Promise.all([getCoursesForUser(user.id), getUsers()]);
    const enrolled = courses.filter((course) => course.studentIds.includes(user.id));

    const entries = await Promise.all(
      enrolled.map(async (course) => {
        const [groups, assignments] = await Promise.all([
          getGroupsByCourse(course.id),
          getAssignmentsByCourse(course.id),
        ]);
        const ackLists = await Promise.all(
          assignments.map((assignment) => getAcknowledgementsForAssignment(assignment.id))
        );
        const acknowledgedGroupIds = new Set<string>();
        for (const list of ackLists) {
          for (const ack of list) {
            if (ack.groupId) acknowledgedGroupIds.add(ack.groupId);
          }
        }
        return { course, groups, acknowledgedGroupIds };
      })
    );

    return { entries, users };
  }, [user]);

  const { data, loading, error, reload } = useAsyncData(fetchData, [user?.id, dataVersion]);

  const totalMyGroups = useMemo(() => {
    if (!user || !data) return 0;
    return data.entries.reduce(
      (sum, entry) => sum + entry.groups.filter((g) => g.memberIds.includes(user.id)).length,
      0
    );
  }, [user, data]);

  const getUserName = (userId: string) =>
    data?.users.find((u) => u.id === userId)?.name ?? 'Unknown student';

  const handleJoin = async (groupId: string) => {
    if (!user) return;
    setJoiningGroupId(groupId);
    try {
      await joinGroup(groupId, user.id);
      toast.success('Joined group.');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to join group.');
    } finally {
      setJoiningGroupId(null);
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { type, group } = pendingAction;
    try {
      if (type === 'leave') {
        await leaveGroup(group.id);
        toast.success(`Left ${group.name}.`);
      } else {
        await deleteGroup(group.id);
        toast.success(`Deleted ${group.name}.`);
      }
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  const entries = data?.entries ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">Groups</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          You are in {totalMyGroups} group{totalMyGroups === 1 ? '' : 's'}
        </p>
      </div>

      <ErrorBanner error={error} onDismiss={reload} />

      {!error && entries.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          <p>You are not enrolled in any courses yet.</p>
          <Link
            to="/student/courses"
            className="mt-2 inline-block text-sm font-medium text-[var(--primary)] underline hover:text-[var(--primary-hover)]"
          >
            Browse available courses
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {entries.map((entry) => {
            const myGroup = user
              ? entry.groups.find((g) => g.memberIds.includes(user.id)) ?? null
              : null;

            return (
              <section
                key={entry.course.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-[var(--soft-blue)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                      {entry.course.code}
                    </span>
                    <h2 className="mt-1.5 truncate text-base font-semibold text-[var(--text-primary)]">
                      {entry.course.name}
                    </h2>
                  </div>

                  {!myGroup && (
                    <button
                      type="button"
                      onClick={() => setCreateForCourseId(entry.course.id)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create group
                    </button>
                  )}
                </div>

                {myGroup ? (
                  (() => {
                    const isLeader = user?.id === myGroup.leaderId;
                    const hasAck = entry.acknowledgedGroupIds.has(myGroup.id);
                    const canLeave = !isLeader && !hasAck;
                    const canDelete = isLeader && myGroup.memberIds.length === 1 && !hasAck;
                    const disabledReason = isLeader
                      ? hasAck
                        ? 'Cannot delete after an assignment is acknowledged.'
                        : myGroup.memberIds.length > 1
                          ? 'Other members must leave before you can delete.'
                          : null
                      : hasAck
                        ? 'Cannot leave after an assignment is acknowledged.'
                        : null;

                    return (
                      <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--background)] p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                              {myGroup.name}
                            </h3>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              Leader: {getUserName(myGroup.leaderId)}
                              {isLeader ? ' (You)' : ''}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              Members:{' '}
                              {myGroup.memberIds
                                .map((id) =>
                                  id === user?.id ? `${getUserName(id)} (You)` : getUserName(id)
                                )
                                .join(', ')}
                            </p>
                          </div>

                          <div className="flex flex-col items-start gap-1.5 sm:items-end">
                            {isLeader ? (
                              <button
                                type="button"
                                disabled={!canDelete}
                                onClick={() => setPendingAction({ type: 'delete', group: myGroup })}
                                className="inline-flex min-h-10 items-center justify-center rounded-md border border-[var(--danger)]/20 bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Delete
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canLeave}
                                onClick={() => setPendingAction({ type: 'leave', group: myGroup })}
                                className="inline-flex min-h-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--border)] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Leave
                              </button>
                            )}
                            {disabledReason && (
                              <p className="max-w-xs text-[11px] text-[var(--text-secondary)] sm:text-right">
                                {disabledReason}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="mt-4">
                    {entry.groups.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        No groups in this course yet. Create one to get started.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
                        {entry.groups.map((group) => (
                          <div
                            key={group.id}
                            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="text-sm font-medium text-[var(--text-primary)]">
                                {group.name}
                              </p>
                              <p className="text-xs text-[var(--text-secondary)]">
                                Leader: {getUserName(group.leaderId)} · {group.memberIds.length}{' '}
                                member{group.memberIds.length === 1 ? '' : 's'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={joiningGroupId === group.id}
                              onClick={() => handleJoin(group.id)}
                              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)] disabled:opacity-60"
                            >
                              {joiningGroupId === group.id ? 'Joining...' : 'Join'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {createForCourseId && user && (
        <CreateGroupModal
          isOpen={Boolean(createForCourseId)}
          onClose={() => setCreateForCourseId(null)}
          courseId={createForCourseId}
          leaderId={user.id}
          onCreated={reload}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        title={pendingAction?.type === 'delete' ? 'Delete group' : 'Leave group'}
        message={
          pendingAction?.type === 'delete'
            ? `Are you sure you want to delete "${pendingAction.group.name}"?`
            : `Are you sure you want to leave "${pendingAction?.group.name ?? ''}"?`
        }
        confirmLabel={pendingAction?.type === 'delete' ? 'Delete' : 'Leave'}
        cancelLabel="Cancel"
        tone="danger"
      />
    </div>
  );
}
