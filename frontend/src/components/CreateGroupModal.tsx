import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { createGroup } from '../api';
import { Modal } from './Modal';

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  scope?: 'course' | 'assignment';
  assignmentId?: string;
  onCreated: () => void;
}

export function CreateGroupModal({
  isOpen,
  onClose,
  courseId,
  scope = 'course',
  assignmentId,
  onCreated,
}: CreateGroupModalProps) {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setNameError(null);
  }, [isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Group name is required.');
      return;
    }

    setIsCreating(true);
    try {
      await createGroup(courseId, trimmed, { scope, assignmentId });
      toast.success('Group created.');
      onCreated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create group.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} titleId="create-group-modal-title" maxWidthClass="max-w-md">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <h2
          id="create-group-modal-title"
          className="text-base font-semibold text-[var(--text-primary)]"
        >
          {scope === 'assignment' ? 'Create assignment-only group' : 'Create a reusable group'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-md p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div>
          <label
            htmlFor="group-name-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Group name
          </label>
          <input
            id="group-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="e.g., Team Beta"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {nameError && <p className="mt-1 text-xs text-[var(--danger)]">{nameError}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating}
            className="rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
          >
            {isCreating ? 'Creating...' : 'Create group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
