import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  SEED_ASSIGNMENTS,
  SEED_SUBMISSIONS,
  SEED_USERS,
  STORAGE_KEYS,
} from '../data/seedData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type {
  Assignment,
  AssignmentPayload,
  SubmissionMap,
  SubmissionRecord,
  User,
} from '../types';

function normalizeSubmissionRecord(raw: unknown): SubmissionRecord | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    return {
      submittedAt: raw,
      isLate: false,
      approvalStatus: 'approved',
    };
  }
  if (typeof raw === 'object' && 'submittedAt' in raw) {
    return raw as SubmissionRecord;
  }
  return null;
}

interface AppContextValue {
  users: User[];
  students: User[];
  admins: User[];
  currentUser: User | null;
  assignments: Assignment[];
  submissions: SubmissionMap;
  darkMode: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  loginAs: (userId: string) => boolean;
  logout: () => void;
  toggleDarkMode: () => void;
  createAssignment: (payload: AssignmentPayload) => Assignment | null;
  updateAssignment: (id: string, updates: Partial<AssignmentPayload>) => boolean;
  deleteAssignment: (id: string) => boolean;
  markSubmitted: (assignmentId: string, submittedFileUrl?: string) => boolean;
  reviewLateSubmission: (
    assignmentId: string,
    studentId: string,
    decision: 'approved' | 'rejected'
  ) => boolean;
  resetDemoData: () => void;
  getAssignedStudents: (assignment: Assignment | null | undefined) => User[];
  getSubmissionRecord: (assignmentId: string, studentId: string) => SubmissionRecord | null;
  isSubmittedBy: (assignmentId: string, studentId: string) => boolean;
  getSubmissionTimestamp: (assignmentId: string, studentId: string) => string | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUserId, setCurrentUserId, userStorageError] = useLocalStorage<string | null>(
    STORAGE_KEYS.currentUserId,
    null
  );
  const [assignments, setAssignments, assignmentsStorageError] = useLocalStorage<Assignment[]>(
    STORAGE_KEYS.assignments,
    SEED_ASSIGNMENTS
  );
  const [submissions, setSubmissions, submissionsStorageError] = useLocalStorage<SubmissionMap>(
    STORAGE_KEYS.submissions,
    SEED_SUBMISSIONS
  );
  const [darkMode, setDarkMode] = useLocalStorage<boolean>(STORAGE_KEYS.darkMode, false);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 250);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const users = SEED_USERS;
  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);
  const admins = useMemo(() => users.filter((u) => u.role === 'admin'), [users]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const error =
    actionError || userStorageError || assignmentsStorageError || submissionsStorageError || null;

  const clearError = useCallback(() => setActionError(null), []);

  const loginAs = useCallback(
    (userId: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target) {
        setActionError('Selected user account could not be found.');
        return false;
      }
      setActionError(null);
      setCurrentUserId(userId);
      return true;
    },
    [users, setCurrentUserId]
  );

  const logout = useCallback(() => {
    setActionError(null);
    setCurrentUserId(null);
  }, [setCurrentUserId]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, [setDarkMode]);

  const createAssignment = useCallback(
    ({
      courseId = 'course-1',
      title,
      description,
      deadline,
      oneDriveLink,
      submissionType = 'individual',
      assignedTo,
    }: AssignmentPayload) => {
      if (!currentUser || currentUser.role !== 'admin') {
        setActionError('Only professors (admins) can create assignments.');
        return null;
      }
      const newAssignment: Assignment = {
        id: `asgn-${Date.now()}`,
        courseId,
        title: title.trim(),
        description: description.trim(),
        deadline,
        oneDriveLink: oneDriveLink.trim(),
        submissionType,
        createdBy: currentUser.id,
        assignedTo,
        createdAt: new Date().toISOString(),
      };
      setAssignments((prev) => [newAssignment, ...prev]);
      return newAssignment;
    },
    [currentUser, setAssignments]
  );

  const updateAssignment = useCallback(
    (id: string, updates: Partial<AssignmentPayload>) => {
      if (!currentUser || currentUser.role !== 'admin') {
        setActionError('Only professors (admins) can edit assignments.');
        return false;
      }
      setAssignments((prev) =>
        prev.map((assignment) =>
          assignment.id === id && assignment.createdBy === currentUser.id
            ? {
                ...assignment,
                ...updates,
                title: updates.title !== undefined ? updates.title.trim() : assignment.title,
                description:
                  updates.description !== undefined
                    ? updates.description.trim()
                    : assignment.description,
                oneDriveLink:
                  updates.oneDriveLink !== undefined
                    ? updates.oneDriveLink.trim()
                    : assignment.oneDriveLink,
              }
            : assignment
        )
      );
      return true;
    },
    [currentUser, setAssignments]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      if (!currentUser || currentUser.role !== 'admin') {
        setActionError('Only professors (admins) can delete assignments.');
        return false;
      }
      setAssignments((prev) =>
        prev.filter(
          (assignment) => !(assignment.id === id && assignment.createdBy === currentUser.id)
        )
      );
      setSubmissions((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return true;
    },
    [currentUser, setAssignments, setSubmissions]
  );

  const markSubmitted = useCallback(
    (assignmentId: string, submittedFileUrl?: string) => {
      if (!currentUser || currentUser.role !== 'student') {
        setActionError('Only students can submit assignments.');
        return false;
      }
      const targetAssignment = assignments.find((a) => a.id === assignmentId);
      const isLate = targetAssignment
        ? new Date() > new Date(targetAssignment.deadline)
        : false;
      const trimmedUrl = submittedFileUrl?.trim();

      const record: SubmissionRecord = {
        submittedAt: new Date().toISOString(),
        isLate,
        approvalStatus: isLate ? 'pending_approval' : 'approved',
        ...(trimmedUrl ? { submittedFileUrl: trimmedUrl } : {}),
      };

      setSubmissions((prev) => ({
        ...prev,
        [assignmentId]: {
          ...(prev[assignmentId] || {}),
          [currentUser.id]: record,
        },
      }));
      return true;
    },
    [currentUser, assignments, setSubmissions]
  );

  const reviewLateSubmission = useCallback(
    (assignmentId: string, studentId: string, decision: 'approved' | 'rejected') => {
      if (!currentUser || currentUser.role !== 'admin') {
        setActionError('Only professors (admins) can review late submissions.');
        return false;
      }
      setSubmissions((prev) => {
        const existing = normalizeSubmissionRecord(prev[assignmentId]?.[studentId]);
        if (!existing) return prev;
        return {
          ...prev,
          [assignmentId]: {
            ...(prev[assignmentId] || {}),
            [studentId]: {
              ...existing,
              approvalStatus: decision,
              reviewedAt: new Date().toISOString(),
            },
          },
        };
      });
      return true;
    },
    [currentUser, setSubmissions]
  );

  const resetDemoData = useCallback(() => {
    setAssignments(SEED_ASSIGNMENTS);
    setSubmissions(SEED_SUBMISSIONS);
    setActionError(null);
  }, [setAssignments, setSubmissions]);

  const getAssignedStudents = useCallback(
    (assignment: Assignment | null | undefined) => {
      if (!assignment) return [];
      if (assignment.assignedTo === 'all') return students;
      const assignedIds = Array.isArray(assignment.assignedTo) ? assignment.assignedTo : [];
      return students.filter((s) => assignedIds.includes(s.id));
    },
    [students]
  );

  const getSubmissionRecord = useCallback(
    (assignmentId: string, studentId: string): SubmissionRecord | null => {
      return normalizeSubmissionRecord(submissions[assignmentId]?.[studentId]);
    },
    [submissions]
  );

  const isSubmittedBy = useCallback(
    (assignmentId: string, studentId: string) => {
      const record = normalizeSubmissionRecord(submissions[assignmentId]?.[studentId]);
      return Boolean(record && record.approvalStatus === 'approved');
    },
    [submissions]
  );

  const getSubmissionTimestamp = useCallback(
    (assignmentId: string, studentId: string) => {
      const record = normalizeSubmissionRecord(submissions[assignmentId]?.[studentId]);
      return record?.submittedAt || null;
    },
    [submissions]
  );

  const value: AppContextValue = {
    users,
    students,
    admins,
    currentUser,
    assignments,
    submissions,
    darkMode,
    isLoading,
    error,
    clearError,
    loginAs,
    logout,
    toggleDarkMode,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    markSubmitted,
    reviewLateSubmission,
    resetDemoData,
    getAssignedStudents,
    getSubmissionRecord,
    isSubmittedBy,
    getSubmissionTimestamp,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
