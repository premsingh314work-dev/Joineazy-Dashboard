import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { listDemoAccounts } from '../api';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoOpen, setIsDemoOpen] = useState(true);

  const { seeded, registered } = listDemoAccounts();
  const seededProfessors = seeded.filter((account) => account.role === 'admin');
  const seededStudents = seeded.filter((account) => account.role === 'student');

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'admin' ? '/professor' : '/student', { replace: true });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemoAccount = (account: User) => {
    setEmail(account.email);
    setPassword(account.password);
    setFieldErrors({});
    setApiError(null);
  };

  const renderAccountRow = (account: User, showRole = false) => (
    <button
      key={account.id}
      type="button"
      onClick={() => fillDemoAccount(account)}
      className="flex min-h-10 w-full flex-col gap-0.5 py-2 text-left text-xs transition-colors hover:text-[var(--primary)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
    >
      <span className="min-w-0 font-medium text-[var(--text-primary)]">
        {account.name}
        {showRole && (
          <span className="ml-1.5 font-normal text-[var(--text-secondary)]">
            ({account.role === 'admin' ? 'Professor' : 'Student'})
          </span>
        )}
      </span>
      <span className="break-all text-[var(--text-secondary)]">
        {account.email} / {account.password}
      </span>
    </button>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--secondary)]">
          JoinEazy
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">Sign in</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Enter your email and password to access your courses.
        </p>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <ErrorBanner error={apiError} onDismiss={() => setApiError(null)} />

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@demo.com"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--primary)] focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--primary)] focus:outline-none"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-10 w-full rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--text-light)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[var(--text-secondary)]">
          Need an account?{' '}
          <Link to="/register" className="font-medium text-[var(--secondary)] hover:underline">
            Register
          </Link>
        </p>
      </div>

      <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <button
          type="button"
          onClick={() => setIsDemoOpen((prev) => !prev)}
          aria-expanded={isDemoOpen}
          className="flex min-h-10 w-full items-center justify-between text-left text-xs font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--secondary)]"
        >
          <span>Demo accounts</span>
          {isDemoOpen ? (
            <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
          )}
        </button>

        {isDemoOpen && (
          <div className="mt-2 space-y-4 border-t border-[var(--border)] pt-3">
            <p className="text-[11px] text-[var(--text-secondary)]">
              Click any row to fill the sign-in form.
            </p>

            <div>
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Professors</p>
              <div className="mt-1 divide-y divide-[var(--border)]">
                {seededProfessors.map((account) => renderAccountRow(account))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Students</p>
              <div className="mt-1 divide-y divide-[var(--border)]">
                {seededStudents.map((account) => renderAccountRow(account))}
              </div>
            </div>

            {registered.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Registered in this browser
                </p>
                <div className="mt-1 divide-y divide-[var(--border)]">
                  {registered.map((account) => renderAccountRow(account, true))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
