import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { joinGroup } from '../api';
import type { Group, User } from '../types';
import { CreateGroupModal } from './CreateGroupModal';

interface CourseGroupsSectionProps {
  courseId: string;
  currentUserId: string;
  groups: Group[];
  roster: User[];
  onGroupUpdated: () => void;
  isCreateModalOpen: boolean;
  onOpenCreateModal: () => void;
  onCloseCreateModal: () => void;
}

export function CourseGroupsSection({
  courseId,
  currentUserId,
  groups,
  roster,
  onGroupUpdated,
  isCreateModalOpen,
  onOpenCreateModal,
  onCloseCreateModal,
}: CourseGroupsSectionProps) {
  const [joiningGroupId, setJoiningGroupId] = useState<string | null>(null);

  const reusableGroups = groups.filter((group) => (group.scope ?? 'course') === 'course');
  const myGroup = reusableGroups.find((group) => group.memberIds.includes(currentUserId)) ?? null;

  const getUserName = (userId: string) =>
    roster.find((student) => student.id === userId)?.name ?? 'Unknown student';

  const handleJoin = async (groupId: string) => {
    setJoiningGroupId(groupId);
    try {
      await joinGroup(groupId);
      toast.success('Joined group.');
      onGroupUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to join group.');
    } finally {
      setJoiningGroupId(null);
    }
  };

  return (
    <section
      id="course-groups-section"
      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Course Group</h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {myGroup
              ? 'Your group for group assignments in this course.'
              : 'Create a new group or join an existing one to submit group assignments.'}
          </p>
        </div>

        {!myGroup && (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create a group
          </button>
        )}
      </div>

      {myGroup ? (
        <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--background)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{myGroup.name}</h3>
            <span className="text-xs text-[var(--text-secondary)]">
              {myGroup.memberIds.length} member{myGroup.memberIds.length === 1 ? '' : 's'}
            </span>
          </div>

          <ul className="mt-3 divide-y divide-[var(--border)] text-xs">
            {myGroup.memberIds.map((memberId) => {
              const isLeader = memberId === myGroup.leaderId;
              return (
                <li key={memberId} className="flex items-center justify-between py-2">
                  <span className="font-medium text-[var(--text-primary)]">
                    {getUserName(memberId)}
                    {memberId === currentUserId ? ' (You)' : ''}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      isLeader
                        ? 'bg-[var(--soft-blue)] text-[var(--primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {isLeader ? 'Leader' : 'Member'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="mt-4">
          {reusableGroups.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              No groups exist in this course yet. Create one to get started.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
              {reusableGroups.map((group) => (
                <div
                  key={group.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{group.name}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Leader: {getUserName(group.leaderId)} · {group.memberIds.length} member
                      {group.memberIds.length === 1 ? '' : 's'}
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

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={onCloseCreateModal}
        courseId={courseId}
        scope="course"
        onCreated={onGroupUpdated}
      />
    </section>
  );
}
