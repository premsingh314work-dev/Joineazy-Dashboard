import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { createCourse, updateCourse } from '../api';
import type { Course } from '../types';
import { Modal } from './Modal';

interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCourse: Course | null;
  onSaved: () => void;
}

interface FormErrors {
  name?: string;
  code?: string;
}

export function CourseModal({ isOpen, onClose, editingCourse, onSaved }: CourseModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingCourse) {
      setName(editingCourse.name);
      setCode(editingCourse.code);
      setDescription(editingCourse.description ?? '');
    } else {
      setName('');
      setCode('');
      setDescription('');
    }
    setErrors({});
  }, [isOpen, editingCourse]);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = 'Course name is required.';
    if (!code.trim()) nextErrors.code = 'Course code is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, { name, code, description });
        toast.success('Course updated.');
      } else {
        await createCourse(name, code, description);
        toast.success('Course created.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} titleId="course-modal-title" maxWidthClass="max-w-lg">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <h2 id="course-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
          {editingCourse ? 'Edit course' : 'Create course'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="course-name-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Course name
          </label>
          <input
            id="course-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Operating Systems"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-xs text-[var(--danger)]">{errors.name}</p>}
        </div>

        <div>
          <label
            htmlFor="course-code-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Course code
          </label>
          <input
            id="course-code-input"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g., CS401"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm uppercase text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.code && <p className="mt-1 text-xs text-[var(--danger)]">{errors.code}</p>}
        </div>

        <div>
          <label
            htmlFor="course-description-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Description <span className="font-normal">(optional)</span>
          </label>
          <textarea
            id="course-description-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short overview of what this course covers..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-10 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : editingCourse ? 'Save changes' : 'Create course'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
