import { X } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
}: ConfirmDialogProps) {
  const isDanger = tone === 'danger';

  return (
    <Modal isOpen={isOpen} onClose={onClose} titleId="confirm-dialog-title" maxWidthClass="max-w-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3
            id="confirm-dialog-title"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            {title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{message}</p>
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

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`rounded-md px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors focus:outline-2 focus:outline-offset-2 ${
            isDanger
              ? 'bg-[var(--danger)] hover:opacity-90 focus:outline-[var(--danger)]'
              : 'bg-[var(--primary)] hover:bg-[var(--primary-hover)] focus:outline-[var(--primary)]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
