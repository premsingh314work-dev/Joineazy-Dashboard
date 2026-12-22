import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/auth';
import { clearStoredToken, getStoredToken } from '../api/db';
import type { Role, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isRestoring: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, role: Role) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [isRestoring, setIsRestoring] = useState<boolean>(() => Boolean(getStoredToken()));

  useEffect(() => {
    const savedToken = getStoredToken();
    if (!savedToken) {
      setIsRestoring(false);
      return;
    }

    let cancelled = false;
    authApi
      .getSession()
      .then((sessionUser) => {
        if (cancelled) return;
        setUser(sessionUser);
        setToken(savedToken);
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredToken();
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const response = await authApi.login(email, password);
    setUser(response.user);
    setToken(response.token);
    return response.user;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, role: Role): Promise<User> => {
      const response = await authApi.register(name, email, password, role);
      setUser(response.user);
      setToken(response.token);
      return response.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isRestoring, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
