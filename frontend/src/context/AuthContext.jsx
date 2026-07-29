import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_EVENT, api, clearSession, getStoredUser, isTokenExpired, saveSession } from '../lib/api';
import { AuthContext } from './auth-context';

/** Sesi hanya dianggap sah bila tokennya ada dan belum kedaluwarsa. */
const readSession = () => (isTokenExpired() ? null : getStoredUser());

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  // Bersihkan sisa sesi yang tokennya sudah lewat masa berlaku saat aplikasi dibuka.
  useEffect(() => {
    if (!user && getStoredUser()) clearSession();
  }, [user]);

  /**
   * api.js membersihkan sesi begitu menerima 401 dari token kedaluwarsa.
   * Listener ini membuat UI ikut berubah tanpa perlu refresh halaman —
   * sebelumnya token yang sudah expired tetap terlihat seperti "masih login".
   */
  useEffect(() => {
    const sync = (event) => setUser(event.detail?.user ?? null);
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password }, { auth: false });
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
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
