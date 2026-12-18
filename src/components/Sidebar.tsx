import { NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { currentUser, resetDemoData } = useApp();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const dashboardPath = isAdmin ? '/admin' : '/student';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-[var(--primary-hover)] text-[var(--text-light)] shadow-xs'
        : 'text-[var(--text-light)]/80 hover:bg-white/10 hover:text-[var(--text-light)]'
    }`;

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
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col bg-[var(--sidebar)] text-[var(--text-light)] transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar Navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-5 lg:hidden">
          <span className="text-sm font-bold text-[var(--text-light)]">Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--text-light)]/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-[var(--text-light)] ${
                  isAdmin ? 'bg-[var(--primary-hover)]' : 'bg-[var(--secondary)]'
                }`}
              >
                {currentUser.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--text-light)]">
                  {currentUser.name}
                </p>
                <p className="truncate text-xs text-[var(--text-light)]/70">
                  {currentUser.department}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--text-light)]">
                {isAdmin ? (
                  <>
                    <ShieldCheck className="h-3 w-3" /> Professor (Admin)
                  </>
                ) : (
                  <>
                    <UserCheck className="h-3 w-3" /> Student
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          <NavLink to={dashboardPath} onClick={onClose} className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            <span>{isAdmin ? 'Manage Assignments' : 'My Assignments'}</span>
          </NavLink>

          <NavLink to="/login" onClick={onClose} className={navLinkClass}>
            <Users className="h-4 w-4" />
            <span>Switch Account</span>
          </NavLink>
        </nav>

        <div className="border-t border-white/15 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs text-[var(--text-light)]/70">
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>Saved locally in browser</span>
          </div>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              onClose();
              navigate(dashboardPath);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-[var(--text-light)] transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </aside>
    </>
  );
}
