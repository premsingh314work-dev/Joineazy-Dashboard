import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { createAssignment, updateAssignment } from '../api';
import type { Assignment, SubmissionType, User } from '../types';
import { Modal } from './Modal';

interface CourseAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  roster: User[];
  editingAssignment: Assignment | null;
  hasAcknowledgements: boolean;
  acknowledgedStudentIds: string[];
  onSaved: () => void;
}

interface FormErrors {
  title?: string;
  description?: string;
  deadline?: string;
  oneDriveLink?: string;
  assignedTo?: string;
}

function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function defaultFutureDeadline(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(17, 0, 0, 0);
  return toDateTimeLocalValue(date.toISOString());
}

export function CourseAssignmentModal({
  isOpen,
  onClose,
  courseId,
  roster,
  editingAssignment,
  hasAcknowledgements,
  acknowledgedStudentIds,
  onSaved,
}: CourseAssignmentModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [oneDriveLink, setOneDriveLink] = useState('');
  const [submissionType, setSubmissionType] = useState<SubmissionType>('individual');
  const [assignMode, setAssignMode] = useState<'all' | 'selected'>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const initialDeadlineValue = editingAssignment
    ? toDateTimeLocalValue(editingAssignment.deadline)
    : '';

  useEffect(() => {
    if (!isOpen) return;
    if (editingAssignment) {
      setTitle(editingAssignment.title);
      setDescription(editingAssignment.description);
      setDeadline(toDateTimeLocalValue(editingAssignment.deadline));
      setOneDriveLink(editingAssignment.oneDriveLink);
      setSubmissionType(editingAssignment.submissionType);
      const target = editingAssignment.assignedTo ?? 'all';
      if (target === 'all') {
        setAssignMode('all');
        setSelectedStudentIds([...acknowledgedStudentIds]);
      } else {
        setAssignMode('selected');
        setSelectedStudentIds([...new Set([...target, ...acknowledgedStudentIds])]);
      }
    } else {
      setTitle('');
      setDescription('');
      setDeadline(defaultFutureDeadline());
      setOneDriveLink('https://1drv.ms/f/');
      setSubmissionType('individual');
      setAssignMode('all');
      setSelectedStudentIds([]);
    }
    setErrors({});
  }, [isOpen, editingAssignment, acknowledgedStudentIds]);

  const ackedSet = new Set(editingAssignment ? acknowledgedStudentIds : []);

  const toggleStudent = (studentId: string) => {
    if (ackedSet.has(studentId)) return;
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title = 'Title is required.';
    }
    if (!description.trim()) {
      nextErrors.description = 'Description is required.';
    }
    if (!deadline) {
      nextErrors.deadline = 'Deadline is required.';
    } else {
      const parsed = new Date(deadline);
      if (Number.isNaN(parsed.getTime())) {
        nextErrors.deadline = 'Enter a valid date and time.';
      } else {
        const isCreating = !editingAssignment;
        const deadlineChanged = deadline !== initialDeadlineValue;
        if ((isCreating || deadlineChanged) && parsed.getTime() <= Date.now()) {
          nextErrors.deadline = 'Deadline cannot be in the past.';
        }
      }
    }

    if (!oneDriveLink.trim()) {
      nextErrors.oneDriveLink = 'OneDrive link is required.';
    } else if (!/^https?:\/\/.+/i.test(oneDriveLink.trim())) {
      nextErrors.oneDriveLink = 'Enter a valid URL starting with http:// or https://.';
    }

    if (
      submissionType === 'individual' &&
      assignMode === 'selected' &&
      selectedStudentIds.length === 0
    ) {
      nextErrors.assignedTo = 'Select at least one student.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const isoDeadline = new Date(deadline).toISOString();
    const assignedTo =
      submissionType === 'group' || assignMode === 'all' ? 'all' : selectedStudentIds;

    setIsSaving(true);
    try {
      if (editingAssignment) {
        await updateAssignment(editingAssignment.id, {
          title,
          description,
          deadline: isoDeadline,
          oneDriveLink,
          submissionType,
          assignedTo,
        });
        toast.success('Assignment updated.');
      } else {
        await createAssignment({
          courseId,
          title,
          description,
          deadline: isoDeadline,
          oneDriveLink,
          submissionType,
          assignedTo,
        });
        toast.success('Assignment created.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save assignment.');
    } finally {
      setIsSaving(false);
    }
  };

  const disableSubmissionType = Boolean(editingAssignment && hasAcknowledgements);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="course-assignment-modal-title"
      maxWidthClass="max-w-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <h2
          id="course-assignment-modal-title"
          className="text-lg font-semibold text-[var(--text-primary)]"
        >
          {editingAssignment ? 'Edit assignment' : 'Create assignment'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="course-assignment-title"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Title
          </label>
          <input
            id="course-assignment-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., REST API Design & OpenAPI Spec"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.title && <p className="mt-1 text-xs text-[var(--danger)]">{errors.title}</p>}
        </div>

        <div>
          <label
            htmlFor="course-assignment-description"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Description
          </label>
          <textarea
            id="course-assignment-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe deliverables and submission instructions..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[var(--danger)]">{errors.description}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="course-assignment-deadline"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Deadline
            </label>
            <input
              id="course-assignment-deadline"
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
            />
            {errors.deadline && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.deadline}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="course-assignment-onedrive"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              OneDrive link
            </label>
            <input
              id="course-assignment-onedrive"
              type="url"
              value={oneDriveLink}
              onChange={(e) => setOneDriveLink(e.target.value)}
              placeholder="https://1drv.ms/..."
              className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
            />
            {errors.oneDriveLink && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.oneDriveLink}</p>
            )}
          </div>
        </div>

        <fieldset disabled={disableSubmissionType}>
          <legend className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Submission type
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={`flex min-h-10 items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                disableSubmissionType ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
              } ${
                submissionType === 'individual'
                  ? 'border-[var(--primary)] bg-[var(--soft-blue)]/40 text-[var(--text-primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
              }`}
            >
              <input
                type="radio"
                name="submissionType"
                value="individual"
                checked={submissionType === 'individual'}
                onChange={() => setSubmissionType('individual')}
                className="accent-[var(--primary)]"
              />
              Individual
            </label>

            <label
              className={`flex min-h-10 items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                disableSubmissionType ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
              } ${
                submissionType === 'group'
                  ? 'border-[var(--primary)] bg-[var(--soft-blue)]/40 text-[var(--text-primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
              }`}
            >
              <input
                type="radio"
                name="submissionType"
                value="group"
                checked={submissionType === 'group'}
                onChange={() => setSubmissionType('group')}
                className="accent-[var(--primary)]"
              />
              Group
            </label>
          </div>
          {disableSubmissionType && (
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Submission type cannot be changed because students have already acknowledged this
              assignment.
            </p>
          )}
        </fieldset>

        {submissionType === 'individual' && (
          <fieldset>
            <legend className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Assign to
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label
                className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  assignMode === 'all'
                    ? 'border-[var(--primary)] bg-[var(--soft-blue)]/40 text-[var(--text-primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                }`}
              >
                <input
                  type="radio"
                  name="assignMode"
                  value="all"
                  checked={assignMode === 'all'}
                  onChange={() => setAssignMode('all')}
                  className="accent-[var(--primary)]"
                />
                All enrolled students ({roster.length})
              </label>

              <label
                className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  assignMode === 'selected'
                    ? 'border-[var(--primary)] bg-[var(--soft-blue)]/40 text-[var(--text-primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                }`}
              >
                <input
                  type="radio"
                  name="assignMode"
                  value="selected"
                  checked={assignMode === 'selected'}
                  onChange={() => setAssignMode('selected')}
                  className="accent-[var(--primary)]"
                />
                Selected students
              </label>
            </div>

            {assignMode === 'selected' && (
              <div className="mt-3 max-h-44 space-y-1 overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--background)] p-2.5">
                {roster.length === 0 ? (
                  <p className="px-2 py-1 text-xs text-[var(--text-secondary)]">
                    No students enrolled in this course yet.
                  </p>
                ) : (
                  roster.map((student) => {
                    const locked = ackedSet.has(student.id);
                    const checked = locked || selectedStudentIds.includes(student.id);
                    return (
                      <label
                        key={student.id}
                        className={`flex min-h-10 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs ${
                          locked
                            ? 'cursor-not-allowed opacity-75'
                            : 'cursor-pointer hover:bg-[var(--surface)]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={locked}
                            onChange={() => toggleStudent(student.id)}
                            className="h-4 w-4 shrink-0 rounded border-[var(--border)] accent-[var(--primary)]"
                          />
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {student.name}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-secondary)]">
                          {locked ? 'Already acknowledged' : student.department}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            )}
            {errors.assignedTo && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.assignedTo}</p>
            )}
          </fieldset>
        )}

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
            className="min-h-10 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving
              ? 'Saving...'
              : editingAssignment
                ? 'Save changes'
                : 'Create assignment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
