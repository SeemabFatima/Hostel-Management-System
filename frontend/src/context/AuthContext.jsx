import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken, setUnauthorizedHandler } from '../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const logout = useCallback(() => { clearToken(); setUser(null); }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api.get('/auth/me').then(r => setUser(r.user)).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  const value = useMemo(() => ({
    user, loading, logout,
    async login(email, password) {
      const r = await api.post('/auth/login', { email, password });
      setToken(r.token); setUser(r.user); return r.user;
    },
    async register(full_name, email, password) {
      const r = await api.post('/auth/register', { full_name, email, password });
      setToken(r.token); setUser(r.user); return r.user;
    }
  }), [user, loading, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
