import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_EVENT, api, clearSession, getStoredUser, isTokenExpired, saveSession } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { AuthContext } from './auth-context';

/** Sesi hanya dianggap sah bila tokennya ada dan belum kedaluwarsa. */
const readSession = () => (isTokenExpired() ? null : getStoredUser());

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  // Bersihkan sisa sesi yang tokennya sudah lewat masa berlaku saat aplikasi dibuka.
  useEffect(() => {
    if (!user && getStoredUser()) clearSession();
  }, [user]);

  useEffect(() => {
    const sync = (event) => {
      const nextUser = event.detail?.user ?? null;
      setUser(nextUser);
      if (!nextUser) queryClient.clear();
    };
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password }, { auth: false });
    queryClient.clear();
    saveSession(data);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(
    async (name, email, password) => {
      // `role` sengaja tidak dikirim — backend juga mengabaikannya.
      await api.post('/auth/register', { name, email, password }, { auth: false });
      return login(email, password);
    },
    [login],
  );

  const logout = useCallback(() => {
    clearSession();
    queryClient.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
