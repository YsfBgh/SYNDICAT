import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

const STORAGE_SESSION = 'syndicpro_ui_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_SESSION);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (!parsed.token) {
          localStorage.removeItem(STORAGE_SESSION);
          setLoading(false);
          return;
        }
        setUser(parsed.user || null);
        setToken(parsed.token || null);
      } catch {
        localStorage.removeItem(STORAGE_SESSION);
      }
    }
    setLoading(false);
  }, []);

  const persistSession = (nextUser, nextToken) => {
    localStorage.setItem(STORAGE_SESSION, JSON.stringify({ user: nextUser, token: nextToken }));
    setUser(nextUser);
    setToken(nextToken);
  };

  const login = async (credentials) => {
    const result = await authService.login(credentials);
    if (result.requiresVerification) return result;
    persistSession(result.user, result.token);
    return result;
  };

  const register = async (payload) => authService.register(payload);

  const verifyOtp = async (payload) => {
    const result = await authService.verifyOtp(payload);
    persistSession(result.user, result.token);
    return result;
  };

  const resendOtp = async (payload) => authService.resendOtp(payload);

  const requestPasswordReset = async (email) => authService.requestPasswordReset(email);

  const resetPassword = async (payload) => {
    const result = await authService.resetPassword(payload);
    persistSession(result.user, result.token);
    return result;
  };

  const activateInvitation = async (payload) => {
    const result = await authService.activateInvitation(payload);
    persistSession(result.user, result.token);
    return result;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_SESSION);
    setUser(null);
    setToken(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      verifyOtp,
      resendOtp,
      requestPasswordReset,
      resetPassword,
      activateInvitation,
      logout,
    }),
    [user, token, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
