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
            ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
            : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-xs ${
              isAdmin ? 'bg-indigo-600' : 'bg-emerald-600'
            }`}
          >
            {user.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {user.name}
              </p>
              {isActive && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {user.department} · {user.email}
            </p>
          </div>
        </div>

        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
          <GraduationCap className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Welcome to JoinEazy Assignments
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">
          Select a seeded Professor or Student account below to explore role-specific dashboards.
          All changes are persisted locally in your browser.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="professors-heading">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2
              id="professors-heading"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Professors (Admin)
            </h2>
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {admins.length}
            </span>
          </div>
          <div className="space-y-3">{admins.map(renderUserCard)}</div>
        </section>

        <section aria-labelledby="students-heading">
          <div className="mb-3 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2
              id="students-heading"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Students
            </h2>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {students.length}
            </span>
          </div>
          <div className="space-y-3">{students.map(renderUserCard)}</div>
        </section>
      </div>
    </div>
  );
}
