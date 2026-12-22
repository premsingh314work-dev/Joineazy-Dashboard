import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, LayoutDashboard, RotateCcw, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { currentUser, resetDemoData } = useApp();
  const navigate = useNavigate();
  const [isResetting, setIsResetting] = useState(false);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const dashboardPath = isAdmin ? '/professor' : '/student';
  const coursesPath = isAdmin ? '/professor/courses' : '/student/courses';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--primary-hover)] text-[var(--text-light)]'
        : 'text-[var(--text-light)]/80 hover:bg-white/10 hover:text-[var(--text-light)]'
    }`;

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await resetDemoData();
      toast.success('Demo data restored');
      onClose();
      navigate(dashboardPath);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not restore demo data.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 shrink-0 flex-col bg-[var(--sidebar)] text-[var(--text-light)] transition-transform duration-200 lg:sticky lg:top-16 lg:z-auto lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:overflow-y-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar Navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-5 lg:hidden">
          <span className="text-sm font-semibold text-[var(--text-light)]">Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[var(--text-light)]/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-white/15 px-5 py-4">
          <p className="truncate text-sm font-semibold text-[var(--text-light)]">
            {currentUser.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--text-light)]/75">
            {currentUser.department}
          </p>
          <p className="mt-2 text-xs text-[var(--text-light)]/70">
            {isAdmin ? 'Professor' : 'Student'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-3">
          <NavLink to={dashboardPath} end onClick={onClose} className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to={coursesPath} onClick={onClose} className={navLinkClass}>
            <BookOpen className="h-4 w-4" />
            <span>{isAdmin ? 'Courses' : 'My Courses'}</span>
          </NavLink>
          {!isAdmin && (
            <NavLink to="/student/groups" onClick={onClose} className={navLinkClass}>
              <Users className="h-4 w-4" />
              <span>Groups</span>
            </NavLink>
          )}
        </nav>

        <div className="border-t border-white/15 p-4">
          <p className="mb-3 text-xs text-[var(--text-light)]/70">Saved locally in browser</p>
          <button
            type="button"
            disabled={isResetting}
            onClick={handleReset}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-[var(--text-light)] transition-colors hover:bg-white/20 disabled:opacity-60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isResetting ? 'Restoring...' : 'Reset Demo Data'}
          </button>
        </div>
      </aside>
    </>
  );
}
