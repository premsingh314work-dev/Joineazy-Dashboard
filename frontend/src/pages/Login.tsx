import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

export function Login() {
  const { admins, students, currentUser } = useApp();
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSelectUser = async (user: User) => {
    await login(user.email, user.password);
    navigate(user.role === 'admin' ? '/admin' : '/student');
  };

  const renderUserRow = (user: User) => {
    const isActive = currentUser?.id === user.id;
    const isAdmin = user.role === 'admin';

    return (
      <button
        key={user.id}
        type="button"
        onClick={() => handleSelectUser(user)}
        className={`group flex w-full items-center justify-between px-4 py-3 text-left transition-colors ${
          isActive ? 'bg-[var(--soft-blue)]/40' : 'hover:bg-[var(--background)]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xs font-semibold text-[var(--text-light)] ${
              isAdmin ? 'bg-[var(--primary)]' : 'bg-[var(--secondary)]'
            }`}
          >
            {user.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">{user.name}</p>
              {isActive && (
                <span className="text-xs font-medium text-[var(--secondary)]">Active</span>
              )}
            </div>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {user.department} · {user.email}
            </p>
          </div>
        </div>

        <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-colors group-hover:text-[var(--primary)]" />
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--secondary)]">
          JoinEazy
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Pick an account to continue. Data is saved in this browser.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="professors-heading">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2
              id="professors-heading"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              Professors
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">{admins.length} accounts</span>
          </div>
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {admins.map(renderUserRow)}
          </div>
        </section>

        <section aria-labelledby="students-heading">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 id="students-heading" className="text-sm font-semibold text-[var(--text-primary)]">
              Students
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">{students.length} accounts</span>
          </div>
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {students.map(renderUserRow)}
          </div>
        </section>
      </div>
    </div>
  );
}
