import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAdmin } from '../src/auth/AuthContext.jsx';
import { AdminQueriesPage, AdminQueryPage } from '../src/pages/AdminQueriesPage.jsx';
import AdminBusinessPage from '../src/pages/AdminBusinessPage.jsx';
import ContactPage from '../src/pages/ContactPage.jsx';
import Layout from '../src/components/Layout.jsx';
import * as api from '../src/api/session.js';
import { getBusiness } from '../src/api/business.js';

vi.mock('../src/api/business.js', () => ({ getBusiness: vi.fn() }));

const general = { id: 41, subject: 'Consulta general de ensayo', message: 'Mensaje sintético', name: 'Persona Demo', email: 'demo@example.test', phone: null, status: 'PENDING', vehicleId: null, vehicle: null, createdAt: '2026-11-20T12:00:00Z' };
const orphan = { ...general, id: 42, subject: 'Consulta de vehículo eliminado' };
const business = { id: 1, businessName: 'Tossi Motors', description: 'Descripción', address: 'Calle 123', phone: '1122334455', email: 'demo@example.test', openingHours: 'Lunes a viernes 9 a 18', whatsapp: null, instagram: null };

function mount(path, withLayout = false) {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><Routes>
    {withLayout ? <Route element={<Layout />}><Route path="/contacto" element={<ContactPage />} /><Route element={<RequireAdmin />}><Route path="/admin/comercio" element={<AdminBusinessPage />} /></Route></Route> : <Route element={<RequireAdmin />}><Route path="/admin/consultas" element={<AdminQueriesPage />} /><Route path="/admin/consultas/:id" element={<AdminQueryPage />} /></Route>}
  </Routes></AuthProvider></MemoryRouter>);
}

beforeEach(() => {
  sessionStorage.clear();
  sessionStorage.setItem('tossi.admin.session', JSON.stringify({ token: 'synthetic-token', role: 'ADMIN', expiresAt: Date.now() + 600000 }));
  vi.spyOn(api, 'request');
  getBusiness.mockReset();
  window.scrollTo = vi.fn();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

test('bandeja filtra y pagina sin cambiar estados; detalle muestra consulta sin vehículo', async () => {
  const user = userEvent.setup();
  api.request.mockImplementation(async (path) => {
    if (path.startsWith('/queries?')) return { data: path.includes('page=2') ? [orphan] : [general], meta: { page: path.includes('page=2') ? 2 : 1, limit: 20, total: 21 } };
    return { data: orphan };
  });
  mount('/admin/consultas');
  await screen.findByRole('link', { name: 'Abrir consulta 41' });
  await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'READ');
  await waitFor(() => expect(api.request).toHaveBeenCalledWith(expect.stringContaining('status=READ'), expect.objectContaining({ access: 'bearer' })));
  await user.click(screen.getByRole('button', { name: 'Siguiente' }));
  await screen.findByRole('link', { name: 'Abrir consulta 42' });
  await user.click(screen.getByRole('link', { name: 'Abrir consulta 42' }));
  await screen.findByText('Mensaje sintético');
  expect(screen.getByText('Consulta general o sin vehículo vinculado')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Ver vehículo asociado' })).toBeNull();
  expect(api.request.mock.calls.every(([, options]) => !options.method)).toBe(true);
  expect(screen.getByRole('link', { name: '← Volver a consultas' }).getAttribute('href')).toContain('status=READ');
});

test('cambio explícito a READ, ANSWERED y PENDING; borrado con confirmación', async () => {
  const user = userEvent.setup(); let current = general;
  api.request.mockImplementation(async (path, options) => {
    if (options.method === 'PATCH') { current = { ...current, status: options.body.status }; return { data: current }; }
    if (options.method === 'DELETE') return { data: null };
    if (path.startsWith('/queries?')) return { data: [current], meta: { page: 1, limit: 20, total: 1 } };
    return { data: current };
  });
  mount('/admin/consultas/41');
  await screen.findByText('Mensaje sintético');
  expect(api.request.mock.calls.every(([, options]) => !options.method)).toBe(true);
  for (const status of ['READ', 'ANSWERED', 'PENDING']) {
    await user.selectOptions(screen.getByLabelText('Estado'), status);
    await user.click(screen.getByRole('button', { name: 'Guardar estado' }));
    await waitFor(() => expect(screen.getByText(`${{ READ: 'Leída', ANSWERED: 'Respondida', PENDING: 'Pendiente' }[status]} · ${status}`)).toBeTruthy());
    expect(api.request).toHaveBeenLastCalledWith('/queries/41/status', expect.objectContaining({ access: 'bearer', method: 'PATCH', body: { status }, expectedStatus: 200 }));
  }
  expect(screen.getByText(/Cambiar el estado no envía un correo/i)).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Eliminar consulta' }));
  expect(api.request.mock.calls.some(([, options]) => options.method === 'DELETE')).toBe(false);
  await user.click(screen.getByRole('button', { name: 'Cancelar' }));
  await user.click(screen.getByRole('button', { name: 'Eliminar consulta' }));
  await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
  await screen.findByRole('heading', { name: 'Consultas' });
  expect(api.request).toHaveBeenCalledWith('/queries/41', expect.objectContaining({ access: 'bearer', method: 'DELETE', expectedStatus: 204 }));
});

test('editar comercio actualiza Contacto y pie mediante lectura pública', async () => {
  const user = userEvent.setup(); let current = business;
  getBusiness.mockImplementation(async () => ({ data: current }));
  api.request.mockImplementation(async (_path, options) => { current = { ...current, ...options.body }; return { data: current }; });
  mount('/admin/comercio', true);
  const hours = await screen.findByLabelText('Horarios');
  await user.clear(hours); await user.type(hours, 'Sábados de 10 a 14');
  await user.click(screen.getByRole('button', { name: 'Guardar información' }));
  await screen.findByText(/Información guardada/);
  expect(api.request).toHaveBeenCalledWith('/admin/business', expect.objectContaining({ access: 'bearer', method: 'PATCH', expectedStatus: 200, body: expect.objectContaining({ openingHours: 'Sábados de 10 a 14' }) }));
  await waitFor(() => expect(screen.getAllByText('Sábados de 10 a 14').some(element => element.tagName === 'DD')).toBe(true));
  await user.click(screen.getByRole('link', { name: 'Ver Contacto' }));
  await waitFor(() => expect(screen.getAllByText('Sábados de 10 a 14').filter(element => element.tagName === 'DD')).toHaveLength(2));
  expect(getBusiness.mock.calls.length).toBeGreaterThanOrEqual(3);
});

test('alta institucional usa POST sólo cuando GET responde 404 y valida obligatorios', async () => {
  const user = userEvent.setup();
  getBusiness.mockRejectedValue({ status: 404 });
  api.request.mockResolvedValue({ data: business });
  mount('/admin/comercio', true);
  await screen.findByText(/Todavía no hay información institucional/);
  await user.click(screen.getByRole('button', { name: 'Guardar información' }));
  expect(api.request).not.toHaveBeenCalled();
  for (const [label, value] of [['Nombre del comercio', business.businessName], ['Descripción', business.description], ['Dirección', business.address], ['Teléfono', business.phone], ['Email', business.email], ['Horarios', business.openingHours]]) await user.type(screen.getByLabelText(label), value);
  await user.click(screen.getByRole('button', { name: 'Guardar información' }));
  await screen.findByText(/Información guardada/);
  expect(api.request).toHaveBeenCalledWith('/admin/business', expect.objectContaining({ access: 'bearer', method: 'POST', expectedStatus: 201 }));
});

test('redactar respuesta prepara correo sin enviar ni cambiar estado', async () => {
  const user=userEvent.setup(); api.request.mockResolvedValue({data:general}); mount('/admin/consultas/41');
  await screen.findByLabelText('Tu respuesta'); expect(screen.getByRole('button',{name:'Enviar'}).disabled).toBe(true);
  await user.type(screen.getByLabelText('Tu respuesta'),'Hola, podemos coordinar una visita.');
  const link=screen.getByRole('link',{name:'Enviar'});const url=new URL(link.getAttribute('href'));
  expect(url.protocol).toBe('mailto:');expect(decodeURIComponent(url.pathname)).toBe(general.email);expect(url.searchParams.get('body')).toBe('Hola, podemos coordinar una visita.');expect(url.searchParams.get('subject')).toBe(`Re: ${general.subject}`);
  expect(api.request.mock.calls.every(([,options])=>!options.method)).toBe(true);
});
