import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { request, login as loginRequest } from '../api/session.js';
const AuthContext = createContext(null);
const key = 'tossi.admin.session';
function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    return saved?.token && saved.role === 'ADMIN' && saved.expiresAt > Date.now() ? saved : null;
  } catch { return null; }
}
export function AuthProvider({ children }) {
  const [session, setSession] = useState(restore);
  const [notice, setNotice] = useState('');
  const clear = useCallback((message = '') => { sessionStorage.removeItem(key); setSession(null); setNotice(typeof message === 'string' ? message : ''); }, []);
  useEffect(() => {
    if (!session) { sessionStorage.removeItem(key); return; }
    const timer = setTimeout(() => clear('Tu sesión venció. Iniciá sesión nuevamente.'), Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session, clear]);
  const login = useCallback(async (body) => {
    const { data } = await loginRequest(body);
    if (data.user.role !== 'ADMIN') throw new Error('Esta cuenta no tiene acceso al panel.');
    const next = { token: data.accessToken, role: data.user.role, expiresAt: Date.now() + data.expiresIn * 1000 };
    sessionStorage.setItem(key, JSON.stringify(next)); setSession(next); setNotice('');
  }, []);
  const privateRequest = useCallback(async (path, options = {}) => {
    try { return await request(path, { ...options, access: 'bearer', token: session?.token }); }
    catch (error) { if ([401, 403].includes(error.status) && !(path === '/users/me' && options.method === 'PATCH' && error.status === 401 && error.code === 'INVALID_CREDENTIALS')) clear('Tu sesión venció o ya no es válida. Iniciá sesión nuevamente.'); throw error; }
  }, [session?.token, clear]);
  const logout = useCallback(async () => {
    try { await privateRequest('/auth/logout', { method: 'POST', expectedStatus: 204 }); clear(); }
    catch (error) { if (![401, 403].includes(error.status)) throw error; }
  }, [privateRequest, clear]);
  const value = useMemo(() => ({ authenticated: !!session, login, logout, privateRequest, clear, notice }), [session, login, logout, privateRequest, clear, notice]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
export function RequireAdmin() {
  const auth = useAuth(); const location = useLocation();
  return auth.authenticated ? <Outlet /> : <Navigate to="/ingresar" replace state={{ from: location.pathname + location.search }} />;
}
