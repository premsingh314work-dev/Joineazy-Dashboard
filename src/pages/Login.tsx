import { useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { User } from '../types';

export function Login() {
  const { admins, students, currentUser, loginAs } = useApp();
  const navigate = useNavigate();

  const handleSelectUser = (user: User) => {
    const ok = loginAs(user.id);
    if (ok) {
      navigate(user.role === 'admin' ? '/admin' : '/student');
    }
  };

  const renderUserCard = (user: User) => {
    const isActive = currentUser?.id === user.id;
    const isAdmin = user.role === 'admin';

    return (
      <button
        key={user.id}
        type="button"
        onClick={() => handleSelectUser(user)}
        className={`group flex w-full items-center justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
          isActive
            ? 'border-[var(--primary)] bg-[var(--success-bg)]/50'
            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--secondary)]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-[var(--text-light)] shadow-xs ${
              isAdmin ? 'bg-[var(--primary)]' : 'bg-[var(--secondary)]'
            }`}
          >
            {user.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                {user.name}
              </p>
              {isActive && (
                <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-light)]">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {user.department} · {user.email}
            </p>
          </div>
        </div>

        <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition group-hover:translate-x-0.5 group-hover:text-[var(--primary)]" />
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)] text-[var(--text-light)] shadow-lg">
          <GraduationCap className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Welcome to JoinEazy Assignments
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
          Select a seeded Professor or Student account below to explore role-specific dashboards.
          All changes are persisted locally in your browser.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="professors-heading">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />
            <h2
              id="professors-heading"
              className="text-base font-bold text-[var(--text-primary)]"
            >
              Professors (Admin)
            </h2>
            <span className="rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
              {admins.length}
            </span>
          </div>
          <div className="space-y-3">{admins.map(renderUserCard)}</div>
        </section>

        <section aria-labelledby="students-heading">
          <div className="mb-3 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[var(--secondary)]" />
            <h2
              id="students-heading"
              className="text-base font-bold text-[var(--text-primary)]"
            >
              Students
            </h2>
            <span className="rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--secondary)]">
              {students.length}
            </span>
          </div>
          <div className="space-y-3">{students.map(renderUserCard)}</div>
        </section>
      </div>
    </div>
  );
}
