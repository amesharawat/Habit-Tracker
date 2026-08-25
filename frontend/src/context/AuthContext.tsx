import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { apiClient } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, timezone: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateUserTimezoneState: (newTimezone: string) => void;
}

interface ApiErrorResponse {
  response?: {
    data?: {
      error?: string;
    };
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await apiClient.get('/auth/me');
        if (res.data.success && res.data.data.user) {
          setUser(res.data.data.user);
        } else {
          localStorage.removeItem('token');
          setToken(null);
        }
      } catch (err) {
        console.error('Failed to load user profile', err);
        localStorage.removeItem('token');
        setToken(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      if (res.data.success) {
        const { user: loggedInUser, token: authToken } = res.data.data;
        setUser(loggedInUser);
        setToken(authToken);
        localStorage.setItem('token', authToken);
        return { success: true };
      }
      return { success: false, error: res.data.error || 'Failed to sign in' };
    } catch (err) {
      const errorMsg = (err as ApiErrorResponse).response?.data?.error || 'Invalid email or password';
      return { success: false, error: errorMsg };
    }
  };

  const register = async (email: string, password: string, timezone: string) => {
    try {
      const res = await apiClient.post('/auth/register', { email, password, timezone });
      if (res.data.success) {
        const { user: registeredUser, token: authToken } = res.data.data;
        setUser(registeredUser);
        setToken(authToken);
        localStorage.setItem('token', authToken);
        return { success: true };
      }
      return { success: false, error: res.data.error || 'Failed to create account' };
    } catch (err) {
      const errorMsg = (err as ApiErrorResponse).response?.data?.error || 'Failed to create account';
      return { success: false, error: errorMsg };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setToken(null);
  };

  const updateUserTimezoneState = (newTimezone: string) => {
    if (user) {
      setUser({ ...user, timezone: newTimezone });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateUserTimezoneState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}