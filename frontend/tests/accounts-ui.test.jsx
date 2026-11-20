import React from 'react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAdmin } from '../src/auth/AuthContext.jsx';
import LoginPage from '../src/pages/LoginPage.jsx';
import { ProfilePage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from '../src/pages/AccountPages.jsx';
import { validateAccount } from '../src/lib/accounts.js';
import * as api from '../src/api/session.js';
const profile = { id: 12, name: 'Ensayo', surname: 'Local', email: 'demo@example.test', phone: '12345678' };
function mount(path, session = false) {
  if (session) sessionStorage.setItem('tossi.admin.session', JSON.stringify({ token: 'synthetic-token', role: 'ADMIN', expiresAt: Date.now() + 600000 }));
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><Routes><Route path="/ingresar" element={<LoginPage />} /><Route path="/registro" element={<RegisterPage />} /><Route path="/recuperar" element={<ForgotPasswordPage />} /><Route path="/restablecer" element={<ResetPasswordPage />} /><Route element={<RequireAdmin />}><Route path="/admin/perfil" element={<ProfilePage />} /><Route path="/admin/usuarios/nuevo" element={<RegisterPage admin />} /></Route></Routes></AuthProvider></MemoryRouter>);
}
beforeEach(() => { sessionStorage.clear(); vi.spyOn(api, 'request').mockResolvedValue({ data: profile }); });
afterEach(cleanup);
test('validaciones respetan teléfono, mínimo de caracteres, máximo UTF-8 y token', () => {
  expect(validateAccount({ password: 'á'.repeat(37), phone: '---', token: 'incorrecto' }, ['password','phone','token'])).toHaveProperty('password');
  expect(validateAccount({ password: 'á'.repeat(36) }, ['password'])).toEqual({});
  expect(validateAccount({ phone: '---' }, ['phone'])).toHaveProperty('phone');
});
test('contraseña actual incorrecta conserva sesión y correo; reautenticación cierra sesión', async () => {
  const user = userEvent.setup(); mount('/admin/perfil', true); const email = await screen.findByLabelText('Correo');
  await user.clear(email); await user.type(email, 'nuevo@example.test');
  await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
  expect(api.request.mock.calls.filter(([, o]) => o.method === 'PATCH')).toHaveLength(0);
  await user.type(screen.getByLabelText(/Contraseña actual/), 'incorrecta');
  api.request.mockRejectedValueOnce({ status: 401, code: 'INVALID_CREDENTIALS' });
  await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
  await screen.findByText(/Tu sesión sigue abierta/); expect(sessionStorage.length).toBe(1); expect(email.value).toBe('nuevo@example.test');
  api.request.mockResolvedValueOnce({ data: { ...profile, email: 'nuevo@example.test', reauthenticationRequired: true } });
  await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
  await screen.findByRole('heading', { name: 'Iniciar sesión' }); expect(sessionStorage.length).toBe(0); expect(screen.getByText(/Correo actualizado/)).toBeTruthy();
});
test('sesión revocada muestra aviso distinto y oculta perfil', async () => {
  api.request.mockRejectedValueOnce({ status: 401, code: 'UNAUTHENTICATED' }); mount('/admin/perfil', true);
  await screen.findByRole('heading', { name: 'Iniciar sesión' }); expect(screen.getByText(/Tu sesión venció/)).toBeTruthy();
});
test('recuperación pública con sesión abierta usa 202 y permite pegar token', async () => {
  const user = userEvent.setup(); mount('/recuperar', true);
  await user.type(screen.getByLabelText('Correo'), 'demo@example.test'); await user.click(screen.getByRole('button', { name: 'Solicitar recuperación' }));
  await screen.findByText(/Solicitud recibida/);
  expect(api.request).toHaveBeenCalledWith('/auth/forgot-password', expect.objectContaining({ access: 'public', expectedStatus: 202 }));
  await user.click(screen.getByRole('link', { name: 'Ya tengo un token' }));
  await user.type(screen.getByLabelText('Token del correo'), 'a'.repeat(64)); await user.type(screen.getByLabelText('Contraseña nueva'), 'SyntheticPass123!');
  api.request.mockRejectedValueOnce({ status: 400, code: 'INVALID_RESET_TOKEN' }); await user.click(screen.getByRole('button', { name: 'Guardar contraseña nueva' }));
  await screen.findByText(/Token inválido/); expect(screen.getByLabelText('Contraseña nueva').value.length).toBeGreaterThan(0);
  api.request.mockResolvedValueOnce({ data: {} }); await user.click(screen.getByRole('button', { name: 'Guardar contraseña nueva' }));
  await screen.findByText(/Contraseña actualizada/); expect(sessionStorage.length).toBe(0); expect(screen.queryByLabelText('Token del correo')).toBeNull();
  expect(api.request).toHaveBeenLastCalledWith('/auth/reset-password', expect.objectContaining({ access: 'public', expectedStatus: 200 }));
});
test.each([['/registro', false, '/auth/register', 'public'], ['/admin/usuarios/nuevo', true, '/admin/users', 'bearer']])('alta en %s respeta acceso y trata conflictos', async (path, session, endpoint, access) => {
  const user = userEvent.setup(); mount(path, session);
  for (const [label, value] of [['Nombre','Ensayo'],['Apellido','Local'],['Correo','demo@example.test'],['Teléfono','12345678'],['Contraseña','SyntheticPass123!']]) await user.type(screen.getByLabelText(label),value);
  api.request.mockRejectedValueOnce({ status: 409, code: session ? 'EMAIL_IN_USE' : 'REGISTRATION_CLOSED' });
  await user.click(screen.getByRole('button', { name: 'Crear administrador' }));
  await screen.findByText(session ? /Este correo ya está registrado/ : /registro inicial está cerrado/);
  expect(api.request).toHaveBeenLastCalledWith(endpoint, expect.objectContaining({ access, method: 'POST', expectedStatus: 201, body: { ...Object.fromEntries(Object.entries(profile).filter(([key]) => key !== 'id')), password: 'SyntheticPass123!' } }));
});
