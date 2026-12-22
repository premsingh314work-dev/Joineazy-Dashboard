import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Link2, X } from 'lucide-react';
import type { Assignment } from '../types';
import { isAssignmentOverdue } from './AssignmentCard';
import { Modal } from './Modal';

interface SubmissionConfirmModalProps {
  assignment: Assignment | null;
  onClose: () => void;
  onConfirm: (assignmentId: string, submittedFileUrl?: string) => void;
}

export function SubmissionConfirmModal({
  assignment,
  onClose,
  onConfirm,
}: SubmissionConfirmModalProps) {
  const [fileUrl, setFileUrl] = useState('');
  const [hasConfirmedUpload, setHasConfirmedUpload] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    if (!assignment) return;
    setFileUrl('');
    setHasConfirmedUpload(false);
    setUrlError(null);
  }, [assignment]);

  const isLate = assignment ? isAssignmentOverdue(assignment.deadline) : false;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!assignment || !hasConfirmedUpload) return;

    const trimmed = fileUrl.trim();
    if (trimmed && !/^https?:\/\/.+/i.test(trimmed)) {
      setUrlError('Enter a valid URL starting with http:// or https://, or leave blank.');
      return;
    }

    onConfirm(assignment.id, trimmed || undefined);
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      titleId="submission-modal-title"
      maxWidthClass="max-w-lg"
    >
      {assignment && (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h3
                id="submission-modal-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Confirm Assignment Submission
              </h3>
              <p className="mt-1 text-xs font-medium text-[var(--secondary)]">
                {assignment.title}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="rounded-md p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div className="rounded-md border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Have you uploaded your completed assignment to the designated Google Drive folder?
              </p>
              <div className="mt-3">
                <a
                  href={assignment.oneDriveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--secondary)] transition-colors hover:border-[var(--secondary)] hover:text-[var(--primary)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Drive Submission Folder
                </a>
              </div>
            </div>

            {isLate && (
              <div className="rounded-md border border-[var(--warning)]/30 bg-[var(--warning-bg)] px-3.5 py-2.5 text-xs text-[var(--warning)]">
                The deadline for this assignment has passed. Your submission will be marked as{' '}
                <strong>Awaiting teacher approval</strong> until reviewed by your professor.
              </div>
            )}

            <div>
              <label
                htmlFor="submitted-file-url"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]"
              >
                <Link2 className="h-3.5 w-3.5" />
                Link to your uploaded file <span className="font-normal">(optional)</span>
              </label>
              <input
                id="submitted-file-url"
                type="url"
                value={fileUrl}
                onChange={(e) => {
                  setFileUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
              />
              {urlError && <p className="mt-1 text-xs text-[var(--danger)]">{urlError}</p>}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={hasConfirmedUpload}
                onChange={(e) => setHasConfirmedUpload(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--border)] accent-[var(--primary)]"
              />
              <span>
                I explicitly confirm that I have uploaded my completed assignment to the designated
                Google Drive folder.
              </span>
            </label>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
              >
                Go Back
              </button>
              <button
                type="submit"
                disabled={!hasConfirmedUpload}
                className="rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirm Submission
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}
