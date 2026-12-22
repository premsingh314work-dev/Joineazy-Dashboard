import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AssignmentCard, isAssignmentOverdue } from '../components/AssignmentCard';
import { AssignmentModal } from '../components/AssignmentModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorBanner } from '../components/ErrorBanner';
import { ListToolbar, type FilterOption } from '../components/ListToolbar';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';

type AdminFilter = 'all' | 'active' | 'past-due';
type AdminSort = 'due-asc' | 'due-desc';

const ADMIN_FILTER_OPTIONS: readonly FilterOption<AdminFilter>[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'past-due', label: 'Overdue' },
];

export function AdminDashboard() {
  const {
    currentUser,
    assignments,
    isLoading,
    error,
    clearError,
    deleteAssignment,
    getAssignedStudents,
    isSubmittedBy,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [sortOrder, setSortOrder] = useState<AdminSort>('due-asc');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [deletingAssignment, setDeletingAssignment] = useState<Assignment | null>(null);

  // Admins see only the assignments they created
  const myCreatedAssignments = useMemo(() => {
    if (!currentUser) return [];
    return assignments.filter((assignment) => assignment.createdBy === currentUser.id);
  }, [assignments, currentUser]);

  const averageCompletion = useMemo(() => {
    if (myCreatedAssignments.length === 0) return 0;
    let totalRates = 0;
    for (const assignment of myCreatedAssignments) {
      const assigned = getAssignedStudents(assignment);
      if (assigned.length === 0) continue;
      const submitted = assigned.filter((student) =>
        isSubmittedBy(assignment.id, student.id)
      ).length;
      totalRates += (submitted / assigned.length) * 100;
    }
    return Math.round(totalRates / myCreatedAssignments.length);
  }, [myCreatedAssignments, getAssignedStudents, isSubmittedBy]);

  const overdueCount = useMemo(
    () => myCreatedAssignments.filter((assignment) => isAssignmentOverdue(assignment.deadline)).length,
    [myCreatedAssignments]
  );

  const filteredAssignments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return myCreatedAssignments
      .filter((assignment) => {
        const pastDue = isAssignmentOverdue(assignment.deadline);
        if (filter === 'active' && pastDue) return false;
        if (filter === 'past-due' && !pastDue) return false;
        if (query) {
          const matchesTitle = assignment.title.toLowerCase().includes(query);
          const matchesDesc = assignment.description.toLowerCase().includes(query);
          if (!matchesTitle && !matchesDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.deadline).getTime();
        const timeB = new Date(b.deadline).getTime();
        return sortOrder === 'due-asc' ? timeA - timeB : timeB - timeA;
      });
  }, [myCreatedAssignments, filter, searchQuery, sortOrder]);

  const openCreateModal = () => {
    setEditingAssignment(null);
    setIsModalOpen(true);
  };

  const openEditModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setIsModalOpen(true);
  };

  if (isLoading) {
    return <LoadingSkeleton rows={2} />;
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onDismiss={clearError} />

      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              Assignment Management
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create assignments, choose who receives them, and review submissions.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            Create Assignment
          </button>
        </div>

        <p className="mt-4 border-t border-[var(--border)] pt-3.5 text-sm text-[var(--text-secondary)]">
          {myCreatedAssignments.length} assignment{myCreatedAssignments.length === 1 ? '' : 's'} ·{' '}
          {averageCompletion}% average completion · {overdueCount} overdue
        </p>
      </section>

      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search your assignments..."
        searchAriaLabel="Search your assignments"
        filterOptions={ADMIN_FILTER_OPTIONS}
        activeFilter={filter}
        onFilterChange={setFilter}
        sortOrder={sortOrder}
        onToggleSort={() => setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))}
      />

      {filteredAssignments.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
          <p>
            {myCreatedAssignments.length === 0
              ? 'You have not created any assignments yet.'
              : 'No assignments match the current search or filter.'}
          </p>
          {myCreatedAssignments.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-2 text-sm font-medium text-[var(--primary)] underline hover:text-[var(--primary-hover)]"
            >
              Create your first assignment
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              role="admin"
              onEdit={openEditModal}
              onDelete={(selected) => setDeletingAssignment(selected)}
            />
          ))}
        </div>
      )}

      <AssignmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingAssignment={editingAssignment}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingAssignment)}
        onClose={() => setDeletingAssignment(null)}
        onConfirm={() => {
          if (deletingAssignment) {
            deleteAssignment(deletingAssignment.id);
          }
        }}
        title="Delete Assignment"
        message={
          deletingAssignment
            ? `Are you sure you want to delete "${deletingAssignment.title}"? This will also remove all student submission records for this assignment.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        tone="danger"
      />
    </div>
  );
}
