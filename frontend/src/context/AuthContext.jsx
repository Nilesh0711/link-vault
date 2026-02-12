import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthSession,
  getAuthToken,
  getCurrentUser,
  getStoredUser,
  loginUser,
  registerUser,
  setAuthSession,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function hydrateUser() {
      const token = getAuthToken();
      if (!token) {
        if (mounted) setAuthReady(true);
        return;
      }

      try {
        const response = await getCurrentUser();
        if (!mounted) return;

        if (response.success && response.data?.user) {
          setUser(response.data.user);
          setAuthSession(token, response.data.user);
        } else {
          clearAuthSession();
          setUser(null);
        }
      } catch (error) {
        clearAuthSession();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthReady(true);
      }
    }

    hydrateUser();

    return () => {
      mounted = false;
    };
  }, []);

  async function login(credentials) {
    setAuthLoading(true);
    try {
      const response = await loginUser(credentials);
      const nextUser = response.data.user;
      setAuthSession(response.data.token, nextUser);
      setUser(nextUser);
      return response;
    } finally {
      setAuthLoading(false);
    }
  }

  async function register(credentials) {
    setAuthLoading(true);
    try {
      const response = await registerUser(credentials);
      const nextUser = response.data.user;
      setAuthSession(response.data.token, nextUser);
      setUser(nextUser);
      return response;
    } finally {
      setAuthLoading(false);
    }
  }

  function logout() {
    clearAuthSession();
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      authReady,
      authLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [authLoading, authReady, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
