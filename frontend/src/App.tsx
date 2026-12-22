import { useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { ProfessorCoursePage } from './pages/ProfessorCoursePage';
import { ProfessorCoursesPage } from './pages/ProfessorCoursesPage';
import { ProfessorDashboard } from './pages/ProfessorDashboard';
import { Register } from './pages/Register';
import { StudentCoursePage } from './pages/StudentCoursePage';
import { StudentCoursesDashboard } from './pages/StudentCoursesDashboard';
import { StudentCoursesPage } from './pages/StudentCoursesPage';
import { StudentGroupsPage } from './pages/StudentGroupsPage';
import type { Role } from './types';

function dashboardPathFor(role: Role): string {
  return role === 'admin' ? '/professor' : '/student';
}

function ProtectedRoute({ role, children }: { role: Role; children: ReactNode }) {
  const { user, isRestoring } = useAuth();
  if (isRestoring) {
    return <LoadingSkeleton rows={3} />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, isRestoring } = useAuth();
  if (isRestoring) {
    return <LoadingSkeleton rows={2} />;
  }
  if (user) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }
  return <>{children}</>;
}

function DefaultRedirect() {
  const { user, isRestoring } = useAuth();
  if (isRestoring) {
    return <LoadingSkeleton rows={3} />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={dashboardPathFor(user.role)} replace />;
}

function AppLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const showSidebar = Boolean(user) && !isAuthPage;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

      <div className="flex flex-1">
        {showSidebar && (
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        )}

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
            <Routes>
              <Route path="/" element={<DefaultRedirect />} />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <Login />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <Register />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/student"
                element={
                  <ProtectedRoute role="student">
                    <StudentCoursesDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/courses"
                element={
                  <ProtectedRoute role="student">
                    <StudentCoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/groups"
                element={
                  <ProtectedRoute role="student">
                    <StudentGroupsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/courses/:courseId"
                element={
                  <ProtectedRoute role="student">
                    <StudentCoursePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/professor"
                element={
                  <ProtectedRoute role="admin">
                    <ProfessorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/professor/courses"
                element={
                  <ProtectedRoute role="admin">
                    <ProfessorCoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/professor/courses/:courseId"
                element={
                  <ProtectedRoute role="admin">
                    <ProfessorCoursePage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<DefaultRedirect />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

function ThemedToaster() {
  const { darkMode } = useApp();
  return <Toaster position="top-right" richColors theme={darkMode ? 'dark' : 'light'} />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppLayout />
          <ThemedToaster />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
