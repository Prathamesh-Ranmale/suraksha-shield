import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/endpoints';
import { getAccessToken, setTokens, clearTokens } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await authApi.me();
      setUser(data.data.user);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
    const handleExpired = () => setUser(null);
    window.addEventListener('ss:auth-expired', handleExpired);
    return () => window.removeEventListener('ss:auth-expired', handleExpired);
  }, [loadUser]);

  const login = async (credentials) => {
    const { data } = await authApi.login(credentials);
    setTokens(data.data);
    setUser(data.data.user);
    return data.data.user;
  };

  const adminLogin = async (credentials) => {
    const { data } = await authApi.adminLogin(credentials);
    setTokens(data.data);
    setUser(data.data.user);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    setTokens(data.data);
    setUser(data.data.user);
    return data.data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore network error on logout
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        adminLogin,
        register,
        logout,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
