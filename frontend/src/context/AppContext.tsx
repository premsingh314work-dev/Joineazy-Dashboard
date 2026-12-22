import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { resetDemoData as apiResetDemoData } from '../api';
import { STORAGE_KEYS } from '../data/seedData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from './AuthContext';
import type { User } from '../types';

interface AppContextValue {
  currentUser: User | null;
  darkMode: boolean;
  dataVersion: number;
  toggleDarkMode: () => void;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user: currentUser } = useAuth();
  const [darkMode, setDarkMode] = useLocalStorage<boolean>(STORAGE_KEYS.darkMode, false);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, [setDarkMode]);

  const resetDemoData = useCallback(async () => {
    await apiResetDemoData();
    setDataVersion((prev) => prev + 1);
  }, []);

  const value: AppContextValue = {
    currentUser,
    darkMode,
    dataVersion,
    toggleDarkMode,
    resetDemoData,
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
