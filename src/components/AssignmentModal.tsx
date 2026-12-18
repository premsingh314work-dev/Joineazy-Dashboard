import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';

interface AssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAssignment?: Assignment | null;
}

interface FormErrors {
  title?: string;
  description?: string;
  dueDate?: string;
  driveLink?: string;
  assignedTo?: string;
}

export function AssignmentModal({
  isOpen,
  onClose,
  editingAssignment = null,
}: AssignmentModalProps) {
  const { students, createAssignment, updateAssignment } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [assignMode, setAssignMode] = useState<'all' | 'selected'>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingAssignment) {
      setTitle(editingAssignment.title);
      setDescription(editingAssignment.description);
      setDueDate(editingAssignment.dueDate);
      setDriveLink(editingAssignment.driveLink);
      if (editingAssignment.assignedTo === 'all') {
        setAssignMode('all');
        setSelectedStudentIds([]);
      } else {
        setAssignMode('selected');
        setSelectedStudentIds(editingAssignment.assignedTo || []);
      }
    } else {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setTitle('');
      setDescription('');
      setDueDate(nextWeek.toISOString().split('T')[0]);
      setDriveLink('https://drive.google.com/drive/folders/');
      setAssignMode('all');
      setSelectedStudentIds([]);
    }
    setErrors({});
  }, [isOpen, editingAssignment]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const toggleStudent = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!title.trim()) nextErrors.title = 'Title is required.';
    if (!description.trim()) nextErrors.description = 'Description is required.';
    if (!dueDate) {
      nextErrors.dueDate = 'Due date is required.';
    } else if (dueDate < todayStr) {
      nextErrors.dueDate = 'Due date cannot be in the past.';
    }
    if (!driveLink.trim()) {
      nextErrors.driveLink = 'Google Drive link is required.';
    } else if (!/^https?:\/\/.+/i.test(driveLink.trim())) {
      nextErrors.driveLink = 'Enter a valid URL starting with http:// or https://';
    }
    if (assignMode === 'selected' && selectedStudentIds.length === 0) {
      nextErrors.assignedTo = 'Select at least one student.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title,
      description,
      dueDate,
      driveLink,
      assignedTo: assignMode === 'all' ? ('all' as const) : selectedStudentIds,
    };

    if (editingAssignment) {
      updateAssignment(editingAssignment.id, payload);
    } else {
      createAssignment(payload);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <h2
            id="assignment-modal-title"
            className="text-lg font-bold text-[var(--text-primary)]"
          >
            {editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="asgn-title"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]"
            >
              Assignment Title
            </label>
            <input
              id="asgn-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., React State Management Lab"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="asgn-description"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]"
            >
              Description & Instructions
            </label>
            <textarea
              id="asgn-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe deliverables and submission guidelines..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.description}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="asgn-due"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]"
              >
                Due Date
              </label>
              <input
                id="asgn-due"
                type="date"
                min={todayStr}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              />
              {errors.dueDate && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.dueDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="asgn-drive"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]"
              >
                Google Drive Submission Link
              </label>
              <input
                id="asgn-drive"
                type="url"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
              />
              {errors.driveLink && (
                <p className="mt-1 text-xs text-[var(--danger)]">{errors.driveLink}</p>
              )}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Assign To
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAssignMode('all')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  assignMode === 'all'
                    ? 'border-[var(--primary)] bg-[var(--success-bg)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--background)]'
                }`}
              >
                All Students ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setAssignMode('selected')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  assignMode === 'selected'
                    ? 'border-[var(--primary)] bg-[var(--success-bg)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--background)]'
                }`}
              >
                Selected Students
              </button>
            </div>

            {assignMode === 'selected' && (
              <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
                {students.map((student) => {
                  const checked = selectedStudentIds.includes(student.id);
                  return (
                    <label
                      key={student.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--surface)]"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(student.id)}
                          className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)]"
                        />
                        <span className="font-medium text-[var(--text-primary)]">
                          {student.name}
                        </span>
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {student.department}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {errors.assignedTo && (
              <p className="mt-1 text-xs text-[var(--danger)]">{errors.assignedTo}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--background)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-[var(--text-light)] shadow-xs transition hover:bg-[var(--primary-hover)]"
            >
              {editingAssignment ? 'Save Changes' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
