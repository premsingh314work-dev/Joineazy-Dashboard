import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { createGroup, joinGroup } from '../api';
import type { Assignment, Group, GroupScope, User } from '../types';
import { getStudentAssignmentGroup, getStudentReusableGroup, normalizeGroup } from '../utils/groups';
import { Modal } from './Modal';

type ChoiceMode = 'menu' | 'create-course' | 'create-assignment' | 'join';

interface GroupChoiceModalProps {
  assignment: Assignment | null;
  courseId: string;
  currentUserId: string;
  groups: Group[];
  roster: User[];
  onClose: () => void;
  onUpdated: () => void;
}

export function GroupChoiceModal({
  assignment,
  courseId,
  currentUserId,
  groups,
  roster,
  onClose,
  onUpdated,
}: GroupChoiceModalProps) {
  const [mode, setMode] = useState<ChoiceMode>('menu');
  const [groupName, setGroupName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!assignment) return;
    setMode('menu');
    setGroupName('');
    setNameError(null);
  }, [assignment]);

  if (!assignment) return null;

  const hasReusableGroup = Boolean(getStudentReusableGroup(groups, currentUserId, courseId));
  const hasAssignmentGroup = Boolean(
    getStudentAssignmentGroup(groups, currentUserId, assignment.id)
  );

  const normalized = groups.map(normalizeGroup).filter((g) => g.courseId === courseId);
  const joinableGroups = normalized.filter((group) => {
    if (group.memberIds.includes(currentUserId)) return false;
    if (group.scope === 'course') return !hasReusableGroup;
    return group.assignmentId === assignment.id && !hasAssignmentGroup;
  });

  const getUserName = (userId: string) =>
    roster.find((student) => student.id === userId)?.name ?? 'Unknown student';

  const handleCreate = async (e: FormEvent, scope: GroupScope) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) {
      setNameError('Group name is required.');
      return;
    }

    setIsBusy(true);
    try {
      await createGroup(courseId, trimmed, {
        scope,
        assignmentId: scope === 'assignment' ? assignment.id : undefined,
      });
      toast.success(
        scope === 'assignment'
          ? 'Created group for this assignment.'
          : 'Created reusable course group.'
      );
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create group.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoin = async (groupId: string) => {
    setIsBusy(true);
    try {
      await joinGroup(groupId);
      toast.success('Joined group.');
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to join group.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      titleId="group-choice-modal-title"
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="min-w-0">
          <h2
            id="group-choice-modal-title"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            Choose a group
          </h2>
          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
            {assignment.title}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {mode === 'menu' && (
        <div className="mt-4 space-y-2.5">
          {!hasReusableGroup && (
            <button
              type="button"
              onClick={() => {
                setGroupName('');
                setNameError(null);
                setMode('create-course');
              }}
              className="flex min-h-10 w-full flex-col rounded-md border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-left transition-colors hover:border-[var(--secondary)] hover:bg-[var(--surface)]"
            >
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Create a reusable group
              </span>
              <span className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Use the same group across group assignments in this course.
              </span>
            </button>
          )}

          {!hasAssignmentGroup && (
            <button
              type="button"
              onClick={() => {
                setGroupName('');
                setNameError(null);
                setMode('create-assignment');
              }}
              className="flex min-h-10 w-full flex-col rounded-md border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-left transition-colors hover:border-[var(--secondary)] hover:bg-[var(--surface)]"
            >
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Create a group for this assignment only
              </span>
              <span className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Overrides your reusable group only for this assignment.
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMode('join')}
            className="flex min-h-10 w-full flex-col rounded-md border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-left transition-colors hover:border-[var(--secondary)] hover:bg-[var(--surface)]"
          >
            <span className="text-sm font-medium text-[var(--text-primary)]">
              Join an existing group
            </span>
            <span className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {joinableGroups.length} group{joinableGroups.length === 1 ? '' : 's'} available to
              join
            </span>
          </button>
        </div>
      )}

      {(mode === 'create-course' || mode === 'create-assignment') && (
        <form
          onSubmit={(e) =>
            handleCreate(e, mode === 'create-assignment' ? 'assignment' : 'course')
          }
          className="mt-4 space-y-4"
          noValidate
        >
          <div>
            <label
              htmlFor="choice-group-name"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Group name
            </label>
            <input
              id="choice-group-name"
              type="text"
              value={groupName}
              onChange={(e) => {
                setGroupName(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder={
                mode === 'create-assignment' ? 'e.g., Sprint Pair 1' : 'e.g., Team Beta'
              }
              className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
            />
            {nameError && <p className="mt-1 text-xs text-[var(--danger)]">{nameError}</p>}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setMode('menu')}
              className="min-h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="min-h-10 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {isBusy
                ? 'Creating...'
                : mode === 'create-assignment'
                  ? 'Create assignment group'
                  : 'Create reusable group'}
            </button>
          </div>
        </form>
      )}

      {mode === 'join' && (
        <div className="mt-4 space-y-4">
          {joinableGroups.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
              No eligible groups are available to join right now.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
              {joinableGroups.map((group) => (
                <div
                  key={group.id}
                  className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {group.name}
                      </p>
                      <span className="rounded bg-[var(--soft-blue)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
                        {group.scope === 'assignment' ? 'This assignment only' : 'Reusable group'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Leader: {getUserName(group.leaderId)} · {group.memberIds.length} member
                      {group.memberIds.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleJoin(group.id)}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] px-3 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setMode('menu')}
              className="min-h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
            >
              Back
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
