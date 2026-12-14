import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthCtx = createContext(null);
export function useAuth() { return useContext(AuthCtx); }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!getToken()) { setLoading(false); return; }
      try { const r = await api('/auth/me'); setUser(r.data.user); }
      catch { setToken(null); }
      finally { setLoading(false); }
    })();
  }, []);

  const login = async (email, password) => {
    const r = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(r.data.token);
    setUser(r.data.user);
    return r;
  };
  const register = async (payload) => {
    const r = await api('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    setToken(r.data.token);
    setUser(r.data.user);
    return r;
  };
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }); } catch {} setToken(null); setUser(null); };

  return <AuthCtx.Provider value={{ user, loading, login, register, logout, updateUser: setUser }}>{children}</AuthCtx.Provider>;
}
