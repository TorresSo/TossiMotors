import React from 'react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, RequireAdmin } from '../src/auth/AuthContext.jsx';
import AdminCategoriesPage from '../src/pages/AdminCategoriesPage.jsx';
import CategoryForm from '../src/components/CategoryForm.jsx';
import CatalogPage from '../src/pages/CatalogPage.jsx';
import * as api from '../src/api/session.js';
import { publicApi } from '../src/api/public.js';
let rows;
function mount() { return render(<MemoryRouter initialEntries={['/admin/categorias']}><AuthProvider><Routes><Route element={<RequireAdmin />}><Route path="/admin/categorias" element={<AdminCategoriesPage />} /></Route><Route path="/vehiculos" element={<CatalogPage />} /></Routes></AuthProvider></MemoryRouter>); }
beforeEach(() => {
  sessionStorage.setItem('tossi.admin.session', JSON.stringify({ token: 'synthetic', role: 'ADMIN', expiresAt: Date.now()+600000 }));
  rows = [{ id: 5, name: 'Ocupada', description: null, active: true }, { id: 8, name: 'Oculta', description: null, active: false }];
  vi.spyOn(api, 'request').mockImplementation(async (path, options) => {
    if (!options.method) return { data: [...rows] };
    if (options.method === 'POST') { const row = { id: 10, ...options.body }; rows.push(row); return { data: row }; }
    if (options.method === 'PATCH') { const row = { id: 10, ...options.body }; rows = rows.map(old => old.id === 10 ? row : old); return { data: row }; }
    if (path.endsWith('/5')) throw { status: 409, message: 'La categoría tiene vehículos asociados.' };
    rows = rows.filter(row => row.id !== 10); return { data: null };
  });
  vi.spyOn(publicApi, 'getCategories').mockImplementation(async () => ({ data: rows.filter(row => row.active) }));
  vi.spyOn(publicApi, 'getVehicles').mockResolvedValue({ data: [], meta: { page: 1, limit: 9, total: 0 } });
});
afterEach(cleanup);
test('alta y edición reutilizan formulario; selector público recibe nombre nuevo y sólo activas', async () => {
  const user = userEvent.setup(); mount(); await screen.findByRole('heading', { name: 'Oculta' });
  await user.click(screen.getByRole('button', { name: 'Nueva categoría' })); await user.type(screen.getByLabelText('Nombre'), 'Temporal');
  await user.click(screen.getByRole('button', { name: 'Guardar categoría' })); await screen.findByText(/guardada \(#10\)/);
  expect(api.request).toHaveBeenCalledWith('/admin/categories', expect.objectContaining({ method: 'POST', expectedStatus: 201, access: 'bearer', body: { name: 'Temporal', description: null, active: true } }));
  await user.click(await screen.findByRole('button', { name: 'Editar Temporal' })); await user.clear(screen.getByLabelText('Nombre')); await user.type(screen.getByLabelText('Nombre'), 'Temporal editada');
  await user.click(screen.getByRole('button', { name: 'Guardar categoría' })); await screen.findByText(/Temporal editada.*guardada/);
  await user.click(screen.getByRole('link', { name: 'Ver selector del catálogo público' })); await screen.findByRole('option', { name: 'Temporal editada' }); expect(screen.queryByRole('option', { name: 'Oculta' })).toBeNull();
});
test('borrado exige confirmación nombrada; cancelar no envía; 409 conserva fila y explica motivo', async () => {
  const user = userEvent.setup(); mount(); await user.click(await screen.findByRole('button', { name: 'Eliminar Ocupada' }));
  expect(screen.getByRole('heading', { name: 'Eliminar «Ocupada»' })).toBeTruthy(); expect(api.request.mock.calls.some(([,o]) => o.method==='DELETE')).toBe(false);
  await user.click(screen.getByRole('button', { name: 'Cancelar' })); await user.click(screen.getByRole('button', { name: 'Eliminar Ocupada' })); await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
  await screen.findByText('La categoría tiene vehículos asociados.'); expect(screen.getByRole('heading', { name: 'Ocupada' })).toBeTruthy();
});
test('categoría vacía desaparece después del 204', async () => {
  rows.push({ id: 10, name: 'Temporal', active: true }); const user = userEvent.setup(); mount(); await user.click(await screen.findByRole('button', { name: 'Eliminar Temporal' })); await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
  await screen.findByText('Categoría «Temporal» eliminada.'); expect(screen.queryByRole('heading', { name: 'Temporal' })).toBeNull();
});
test('límites, duplicado y error de red conservan entrada; bloqueo mientras envía', async () => {
  const user = userEvent.setup(); const save = vi.fn().mockRejectedValueOnce({ status: 409, message: 'El nombre de categoría ya existe.' }); render(<CategoryForm onSave={save} onCancel={() => {}} />);
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'x'.repeat(81) } }); await user.click(screen.getByRole('button', { name: 'Guardar categoría' })); expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Duplicada' } }); fireEvent.change(screen.getByLabelText('Descripción (opcional)'), { target: { value: 'x'.repeat(501) } }); await user.click(screen.getByRole('button', { name: 'Guardar categoría' })); expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Descripción (opcional)'), { target: { value: 'Conservar' } }); await user.click(screen.getByRole('button', { name: 'Guardar categoría' })); await screen.findByText('El nombre de categoría ya existe.'); expect(screen.getByLabelText('Descripción (opcional)').value).toBe('Conservar');
  let reject; save.mockImplementationOnce(() => new Promise((_, no) => { reject=no; })); await user.dblClick(screen.getByRole('button', { name: 'Guardar categoría' })); expect(save).toHaveBeenCalledTimes(2); reject({ message: 'Sin conexión' }); await screen.findByText('Sin conexión'); expect(screen.getByLabelText('Nombre').value).toBe('Duplicada');
});
