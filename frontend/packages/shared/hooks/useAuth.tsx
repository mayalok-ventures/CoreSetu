import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, setAuthToken } from '../lib/api-client';

export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  bannerImage?: string;
  headline?: string;
  bio?: string;
  location?: string;
  website?: string;
  profileType?: 'jobseeker' | 'company' | 'college' | 'creator';
  postCount?: number;
  createdAt?: string;
}

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData extends LoginCredentials {
  name: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

      // No token → not logged in, skip API call
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await apiClient.get('/auth/me', { timeout: 10000 });
        setUser(res.data);
      } catch (error: any) {
        const status = error?.response?.status;
        // Only logout if server explicitly says unauthorized (401)
        // Network errors, timeouts, rate limits (429), server errors (5xx) → keep token, don't logout
        if (status === 401) {
          localStorage.removeItem('access_token');
          setUser(null);
        }
        // For 429 / network errors / timeouts — user stays logged in with cached token
        // The next request might succeed once rate limit resets
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const res = await apiClient.post('/auth/login', credentials);
    if (res.data.access_token) localStorage.setItem('access_token', res.data.access_token);
    setUser(res.data.user);
  };

  const register = async (data: RegisterData) => {
    const res = await apiClient.post('/auth/register', data);
    if (res.data.access_token) localStorage.setItem('access_token', res.data.access_token);
    setUser(res.data.user);
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore network / auth errors on logout
    }
    localStorage.removeItem('access_token');
    setUser(null);
  };

  const updateUser = (data: Partial<User>) => {
    setUser(prev => (prev ? { ...prev, ...data } : (data as User)));
  };

  const refreshUser = async () => {
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
    } catch (error: any) {
      if (error?.response?.status === 401) {
        localStorage.removeItem('access_token');
        setUser(null);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
