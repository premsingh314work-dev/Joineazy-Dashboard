import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink, X } from 'lucide-react';
import { toast } from 'sonner';
import { reviewAcknowledgement } from '../api';
import type { Acknowledgement, Assignment, Group, User } from '../types';
import { getAssignmentGroupsWithEffectiveMembers } from '../utils/groups';
import { formatDateTimeDDMMYYYY } from './AssignmentCard';
import { ProgressBar } from './ProgressBar';

interface AssignmentTrackingPanelProps {
  assignment: Assignment;
  roster: User[];
  groups: Group[];
  acknowledgements: Acknowledgement[];
  onReviewed: () => void;
}

function getStatusBadge(ack: Acknowledgement | undefined): {
  label: string;
  classes: string;
} {
  if (!ack) {
    return {
      label: 'Not submitted',
      classes: 'bg-[var(--border)] text-[var(--text-secondary)]',
    };
  }
  if (ack.approvalStatus === 'pending_approval') {
    return {
      label: 'Late - awaiting approval',
      classes: 'bg-[var(--warning-bg)] text-[var(--warning)]',
    };
  }
  if (ack.approvalStatus === 'rejected') {
    return {
      label: 'Rejected',
      classes: 'bg-[var(--danger-bg)] text-[var(--danger)]',
    };
  }
  return {
    label: `Submitted (${formatDateTimeDDMMYYYY(ack.acknowledgedAt)})`,
    classes: 'bg-[var(--success-bg)] text-[var(--success)]',
  };
}

export function AssignmentTrackingPanel({
  assignment,
  roster,
  groups,
  acknowledgements,
  onReviewed,
}: AssignmentTrackingPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const isGroup = assignment.submissionType === 'group';
  const assignedTo = assignment.assignedTo ?? 'all';
  const assignedRoster = isGroup
    ? roster
    : assignedTo === 'all'
      ? roster
      : roster.filter((student) => assignedTo.includes(student.id));
  const effectiveGroups = isGroup
    ? getAssignmentGroupsWithEffectiveMembers(groups, assignment.courseId, assignment.id)
    : [];
  const totalCount = isGroup ? effectiveGroups.length : assignedRoster.length;
  const approvedCount = isGroup
    ? effectiveGroups.filter(({ group }) =>
        acknowledgements.some(
          (ack) => ack.groupId === group.id && ack.approvalStatus === 'approved'
        )
      ).length
    : assignedRoster.filter((student) =>
        acknowledgements.some(
          (ack) => ack.studentId === student.id && ack.approvalStatus === 'approved'
        )
      ).length;

  const summaryLabel = isGroup
    ? `${approvedCount} of ${totalCount} group${totalCount === 1 ? '' : 's'} submitted`
    : `${approvedCount} of ${totalCount} student${totalCount === 1 ? '' : 's'} submitted`;

  const groupedStudentIds = new Set(
    effectiveGroups.flatMap(({ effectiveMemberIds }) => effectiveMemberIds)
  );
  const ungroupedStudents = isGroup
    ? roster.filter((student) => !groupedStudentIds.has(student.id))
    : [];

  const handleReview = async (ackId: string, decision: 'approved' | 'rejected') => {
    setReviewingId(ackId);
    try {
      await reviewAcknowledgement(ackId, decision);
      toast.success(
        decision === 'approved' ? 'Late submission accepted.' : 'Late submission rejected.'
      );
      onReviewed();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to review submission.');
    } finally {
      setReviewingId(null);
    }
  };

  const getUserName = (userId: string) =>
    roster.find((student) => student.id === userId)?.name ?? 'Unknown student';

  return (
    <div className="mt-4 border-t border-[var(--border)] pt-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <ProgressBar value={approvedCount} max={totalCount} label={summaryLabel} size="sm" />
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--border)]"
        >
          <span>{expanded ? 'Hide details' : 'View details'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3">
          {!isGroup ? (
            assignedRoster.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No students assigned to this assignment.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {assignedRoster.map((student) => {
                  const ack = acknowledgements.find((item) => item.studentId === student.id);
                  const badge = getStatusBadge(ack);
                  const isBusy = reviewingId === ack?.id;

                  return (
                    <div
                      key={student.id}
                      className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {student.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {student.email}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      {ack?.submittedFileUrl && (
                        <a
                          href={ack.submittedFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open submitted work
                        </a>
                      )}

                      {ack?.approvalStatus === 'pending_approval' && (
                        <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(ack.id, 'approved')}
                            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--success)] px-2 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(ack.id, 'rejected')}
                            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--danger)] px-2 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            <X className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-4">
              {effectiveGroups.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No groups apply to this assignment yet.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {effectiveGroups.map(({ group, effectiveMemberIds }) => {
                    const ack = acknowledgements.find((item) => item.groupId === group.id);
                    const badge = getStatusBadge(ack);
                    const isBusy = reviewingId === ack?.id;

                    return (
                      <div
                        key={group.id}
                        className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate font-semibold text-[var(--text-primary)]">
                                {group.name}
                              </p>
                              <span className="rounded bg-[var(--soft-blue)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--primary)]">
                                {group.scope === 'assignment'
                                  ? 'This assignment only'
                                  : 'Reusable group'}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                              Leader: {getUserName(group.leaderId)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                              Members: {effectiveMemberIds.map(getUserName).join(', ')}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        {ack?.submittedFileUrl && (
                          <a
                            href={ack.submittedFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--secondary)] hover:text-[var(--primary)] hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open submitted work
                          </a>
                        )}

                        {ack?.approvalStatus === 'pending_approval' && (
                          <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(ack.id, 'approved')}
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--success)] px-2 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" />
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReview(ack.id, 'rejected')}
                              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md bg-[var(--danger)] px-2 py-2 text-[11px] font-medium text-[var(--text-light)] transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              <X className="h-3 w-3" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {ungroupedStudents.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                    Not in a group
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ungroupedStudents.map((student) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {student.name}
                        </span>
                        <span className="shrink-0 rounded bg-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          Not submitted
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
