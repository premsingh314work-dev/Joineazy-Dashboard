import { useMemo, useState } from 'react';
import { ArrowUpDown, ClipboardList, Plus, Search } from 'lucide-react';
import { AssignmentCard, isAssignmentOverdue } from '../components/AssignmentCard';
import { AssignmentModal } from '../components/AssignmentModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import type { Assignment } from '../types';

type AdminFilter = 'all' | 'active' | 'past-due';
type AdminSort = 'due-asc' | 'due-desc';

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

  // Admins see ONLY the assignments they created
  const myCreatedAssignments = useMemo(() => {
    if (!currentUser) return [];
    return assignments.filter((a) => a.createdBy === currentUser.id);
  }, [assignments, currentUser]);

  const averageCompletion = useMemo(() => {
    if (myCreatedAssignments.length === 0) return 0;
    let totalRates = 0;
    for (const asgn of myCreatedAssignments) {
      const assigned = getAssignedStudents(asgn);
      if (assigned.length === 0) continue;
      const submitted = assigned.filter((s) => isSubmittedBy(asgn.id, s.id)).length;
      totalRates += (submitted / assigned.length) * 100;
    }
    return Math.round(totalRates / myCreatedAssignments.length);
  }, [myCreatedAssignments, getAssignedStudents, isSubmittedBy]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myCreatedAssignments
      .filter((asgn) => {
        const pastDue = isAssignmentOverdue(asgn.dueDate);
        if (filter === 'active' && pastDue) return false;
        if (filter === 'past-due' && !pastDue) return false;
        if (q) {
          const matchesTitle = asgn.title.toLowerCase().includes(q);
          const matchesDesc = asgn.description.toLowerCase().includes(q);
          if (!matchesTitle && !matchesDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.dueDate).getTime();
        const timeB = new Date(b.dueDate).getTime();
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
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
              Assignment Management
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Create assignments, assign students, and monitor class submission rates.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Assignment
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Created by You
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {myCreatedAssignments.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Avg. Class Completion
            </p>
            <p className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">
              {averageCompletion}%
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 sm:col-span-1 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Past Due</p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {myCreatedAssignments.filter((a) => isAssignmentOverdue(a.dueDate)).length}
            </p>
          </div>
        </div>
      </section>

      {/* Search, Filter & Sort */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your assignments..."
            aria-label="Search your assignments"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'past-due', label: 'Past Due' },
            ] as { id: AdminFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === item.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'due-asc' ? 'due-desc' : 'due-asc'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder === 'due-asc' ? 'Due Soonest' : 'Due Latest'}
          </button>
        </div>
      </section>

      {/* Assignments List */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <ClipboardList className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {myCreatedAssignments.length === 0
              ? 'You have not created any assignments yet.'
              : 'No assignments match your filter.'}
          </p>
          {myCreatedAssignments.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Your First Assignment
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
              onDelete={(asgn) => setDeletingAssignment(asgn)}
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
