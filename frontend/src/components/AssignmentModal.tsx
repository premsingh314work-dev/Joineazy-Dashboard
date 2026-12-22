import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';
import { Modal } from './Modal';

interface AssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAssignment?: Assignment | null;
}

interface FormErrors {
  title?: string;
  description?: string;
  deadline?: string;
  oneDriveLink?: string;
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
  const [deadline, setDeadline] = useState('');
  const [oneDriveLink, setOneDriveLink] = useState('');
  const [assignMode, setAssignMode] = useState<'all' | 'selected'>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingAssignment) {
      setTitle(editingAssignment.title);
      setDescription(editingAssignment.description);
      setDeadline(editingAssignment.deadline.split('T')[0]);
      setOneDriveLink(editingAssignment.oneDriveLink);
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
      setDeadline(nextWeek.toISOString().split('T')[0]);
      setOneDriveLink('https://1drv.ms/f/');
      setAssignMode('all');
      setSelectedStudentIds([]);
    }
    setErrors({});
  }, [isOpen, editingAssignment]);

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
    if (!deadline) {
      nextErrors.deadline = 'Deadline is required.';
    } else if (deadline < todayStr) {
      nextErrors.deadline = 'Deadline cannot be in the past.';
    }
    if (!oneDriveLink.trim()) {
      nextErrors.oneDriveLink = 'OneDrive link is required.';
    } else if (!/^https?:\/\/.+/i.test(oneDriveLink.trim())) {
      nextErrors.oneDriveLink = 'Enter a valid URL starting with http:// or https://';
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
      deadline: deadline.includes('T') ? deadline : `${deadline}T23:59:00`,
      oneDriveLink,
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="assignment-modal-title"
      maxWidthClass="max-w-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <h2
          id="assignment-modal-title"
          className="text-lg font-semibold text-[var(--text-primary)]"
        >
          {editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="assignment-title"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Assignment title
          </label>
          <input
            id="assignment-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., React State Management Lab"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.title && <p className="mt-1 text-xs text-[var(--danger)]">{errors.title}</p>}
        </div>

        <div>
          <label
            htmlFor="assignment-description"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Description and instructions
          </label>
          <textarea
            id="assignment-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe deliverables and submission guidelines..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[var(--danger)]">{errors.description}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="assignment-due"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Due date
            </label>
            <input
              id="assignment-due"
              type="date"
              min={todayStr}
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
              htmlFor="assignment-drive"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              OneDrive submission link
            </label>
            <input
              id="assignment-drive"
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

        <div>
          <span className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
            Assign to
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAssignMode('all')}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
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
              className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                assignMode === 'selected'
                  ? 'border-[var(--primary)] bg-[var(--success-bg)] text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--background)]'
              }`}
            >
              Selected Students
            </button>
          </div>

          {assignMode === 'selected' && (
            <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--background)] p-3">
              {students.map((student) => {
                const checked = selectedStudentIds.includes(student.id);
                return (
                  <label
                    key={student.id}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-[var(--surface)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(student.id)}
                        className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)]"
                      />
                      <span className="font-medium text-[var(--text-primary)]">{student.name}</span>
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
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            {editingAssignment ? 'Save Changes' : 'Create Assignment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
