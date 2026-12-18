import { useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, Menu, Moon, Sun, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NavbarProps {
  onToggleSidebar: () => void;
}

export function Navbar({ onToggleSidebar }: NavbarProps) {
  const { currentUser, darkMode, toggleDarkMode, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {currentUser && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation menu"
              className="inline-flex items-center justify-center rounded-xl p-2 text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--text-light)] shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                JoinEazy
              </span>
              <span className="ml-2 hidden rounded-md bg-[var(--background)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] sm:inline-block">
                Assignments
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {currentUser && (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--background)]"
              >
                <Users className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Switch User</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--border)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
