import React from 'react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAdmin } from '../src/auth/AuthContext.jsx';
import LoginPage from '../src/pages/LoginPage.jsx';
import { AdminLayout, AdminQueriesPage, AdminQueryPage } from '../src/pages/AdminQueriesPage.jsx';
import * as api from '../src/api/session.js';
const row = { id: 75, subject: 'Ensayo etapa 03', message: 'Mensaje de ensayo', name: 'Persona ficticia', email: 'demo@example.test', status: 'PENDING', createdAt: '2026-11-19T12:00:00Z', vehicleId: 17, vehicle: { id: 17, brand: 'Toyota', model: 'Yaris' } };
function mount(path) { return render(<MemoryRouter initialEntries={[path]}><AuthProvider><Routes><Route path="/ingresar" element={<LoginPage />} /><Route element={<RequireAdmin />}><Route path="/admin" element={<AdminLayout />}><Route path="consultas" element={<AdminQueriesPage />} /><Route path="consultas/:id" element={<AdminQueryPage />} /></Route></Route></Routes></AuthProvider></MemoryRouter>); }
function save() { sessionStorage.setItem('tossi.admin.session', JSON.stringify({ token: 'synthetic-token', role: 'ADMIN', expiresAt: Date.now() + 600000 })); }
beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(api, 'login').mockResolvedValue({ data: { accessToken: 'synthetic-token', expiresIn: 3600, user: { role: 'ADMIN' } } });
  vi.spyOn(api, 'request').mockImplementation(async (path) => path === '/auth/logout' ? { data: null } : path.startsWith('/queries?') ? { data: [row], meta: { page: 1, limit: 20, total: 1 } } : { data: row });
});
afterEach(cleanup);
test('entrada directa sin sesión oculta consultas y vuelve al detalle después del login', async () => {
  const user = userEvent.setup(); mount('/admin/consultas/75');
  await screen.findByRole('heading', { name: 'Iniciar sesión' });
  expect(api.request).not.toHaveBeenCalled(); expect(screen.queryByText('Mensaje de ensayo')).toBeNull();
  await user.type(screen.getByLabelText('Email'), 'demo@example.test'); await user.type(screen.getByLabelText('Contraseña'), 'SyntheticPassword!');
  await user.click(screen.getByRole('button', { name: 'Ingresar', exact: true }));
  await screen.findByRole('heading', { name: 'Consulta #75' });
  expect(screen.getByText('Pendiente · PENDING')).toBeTruthy();
  expect(api.request.mock.calls.every(([path, options]) => path.startsWith('/queries') && !options.method)).toBe(true);
});
test('sesión sobrevive recarga; detalle sólo GET y logout exige 204 en servidor', async () => {
  save(); const user = userEvent.setup(); let app = mount('/admin/consultas');
  await screen.findByRole('link', { name: 'Abrir consulta 75' });
  await user.click(screen.getByRole('link', { name: 'Abrir consulta 75' }));
  await screen.findByText('Mensaje de ensayo'); app.unmount(); app = mount('/admin/consultas/75');
  await screen.findByText('Mensaje de ensayo');
  await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await screen.findByRole('heading', { name: 'Iniciar sesión' });
  expect(api.request).toHaveBeenCalledWith('/auth/logout', expect.objectContaining({ access: 'bearer', method: 'POST', expectedStatus: 204, token: 'synthetic-token' }));
  expect(sessionStorage.getItem('tossi.admin.session')).toBeNull(); expect(screen.queryByText('Mensaje de ensayo')).toBeNull();
});
test('logout fallido conserva sesión para reintentar', async () => {
  save(); const user = userEvent.setup(); mount('/admin/consultas'); await screen.findByRole('link', { name: 'Abrir consulta 75' });
  api.request.mockRejectedValueOnce({ status: 503 }); await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
  await screen.findByText(/No pudimos cerrar la sesión en el servidor/); expect(sessionStorage.getItem('tossi.admin.session')).not.toBeNull();
});
test('401 revocado elimina datos privados y redirige al login', async () => {
  save(); api.request.mockRejectedValueOnce({ status: 401 }); mount('/admin/consultas');
  await screen.findByRole('heading', { name: 'Iniciar sesión' });
  expect(sessionStorage.getItem('tossi.admin.session')).toBeNull(); expect(screen.queryByText('Ensayo etapa 03')).toBeNull();
});
test('credenciales incorrectas no crean sesión', async () => {
  api.login.mockRejectedValueOnce({ status: 401, message: 'Email o contraseña incorrectos.' });
  const user = userEvent.setup(); mount('/ingresar');
  await user.type(screen.getByLabelText('Email'), 'demo@example.test'); await user.type(screen.getByLabelText('Contraseña'), 'wrong');
  await user.click(screen.getByRole('button', { name: 'Ingresar', exact: true }));
  await screen.findByText('Email o contraseña incorrectos.'); expect(sessionStorage.getItem('tossi.admin.session')).toBeNull();
});
