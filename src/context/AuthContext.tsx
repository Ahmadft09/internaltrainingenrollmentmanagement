import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, ApiError } from '../api/client';
import { UserRole, UserSummary } from '../types/api';

interface AuthContextValue {
  user: UserSummary | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserSummary>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department?: string;
  }) => Promise<UserSummary>;
  logout: () => void;
}

const TOKEN_STORAGE_KEY = 'trainhub_jwt_token';
const USER_STORAGE_KEY = 'trainhub_user';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<UserSummary | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserSummary;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(token));

  const persistSession = useCallback((nextToken: string, nextUser: UserSummary) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const { user: freshUser } = await apiClient.me(token);
        if (active) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
        }
      } catch (err) {
        if (active && err instanceof ApiError && err.status === 401) {
          logout();
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await apiClient.login({ email, password });
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      department?: string;
    }) => {
      const result = await apiClient.register(input);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
