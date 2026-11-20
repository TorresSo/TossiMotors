import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import CatalogPage from '../src/pages/CatalogPage.jsx';
import VehiclePage from '../src/pages/VehiclePage.jsx';
import BusinessDetails from '../src/components/BusinessDetails.jsx';
import VehicleImage from '../src/components/VehicleImage.jsx';
import VehicleCard from '../src/components/VehicleCard.jsx';
import { publicApi } from '../src/api/public.js';

const unit = { id: 17, name: 'Toyota Yaris XS', categoryId: 16, category: { id: 16, name: 'Hatchback' }, condition: 'ZERO_KM', available: true, year: 2026, fuelType: 'Nafta', transmission: 'Manual', mileage: 0, price: '28000000.00', description: 'Unidad sintética de prueba', images: [{ id: 30, imageUrl: 'https://example.test/yaris.jpg' }, { id: 31, imageUrl: 'https://example.test/yaris-side.jpg' }] };
function Location() { const location = useLocation(); return <div data-testid="url">{location.pathname}{location.search}</div>; }
function mount(path = '/vehiculos') {
  return render(<MemoryRouter initialEntries={[path]}><Location /><Routes><Route path="/vehiculos" element={<CatalogPage />} /><Route path="/vehiculos/:id" element={<VehiclePage />} /></Routes></MemoryRouter>);
}
beforeEach(() => {
  vi.spyOn(publicApi, 'getCategories').mockResolvedValue({ data: [{ id: 16, name: 'Hatchback' }] });
  vi.spyOn(publicApi, 'getVehicles').mockImplementation(async (query) => {
    const p = new URLSearchParams(query);
    const empty = p.get('q') === 'sin-coincidencias';
    return { data: empty ? [] : [unit], meta: { page: Number(p.get('page')), limit: 9, total: empty ? 0 : 21 } };
  });
  vi.spyOn(publicApi, 'getVehicle').mockResolvedValue({ data: unit });
});
afterEach(cleanup);

test('buscar por texto/categoría, entrar, recargar ficha y volver conserva selección e ID', async () => {
  const user = userEvent.setup();
  let app = mount();
  await screen.findByRole('heading', { name: 'Toyota Yaris XS' });
  await user.click(screen.getByRole('button', { name: /Filtros/ }));
  expect(screen.getByRole('button', { name: /Filtros/ }).getAttribute('aria-expanded')).toBe('true');
  await user.type(screen.getByLabelText('Buscar vehículo'), 'Toyota');
  await user.selectOptions(screen.getByLabelText('Categoría'), '16');
  await user.click(screen.getByRole('button', { name: 'Buscar', exact: true }));
  await waitFor(() => expect(screen.getByTestId('url').textContent).toContain('q=Toyota&categoryId=16'));
  await user.click(await screen.findByRole('link', { name: /Ver detalle/ }));
  await screen.findByText('Publicación #17');
  const path = screen.getByTestId('url').textContent;
  expect(path).toContain('/vehiculos/17?');
  app.unmount();
  app = mount(path); // Nueva instancia del router: simula abrir la URL de ficha desde cero.
  await screen.findByText('Publicación #17');
  await user.click(screen.getByRole('link', { name: /Volver al catálogo/ }));
  await screen.findByRole('heading', { name: 'Toyota Yaris XS' });
  expect(screen.getByLabelText('Buscar vehículo').value).toBe('Toyota');
  expect(screen.getByLabelText('Categoría').value).toBe('16');
  expect(document.querySelector('[data-vehicle-id="17"]')).not.toBeNull();
});

test('vacío ofrece limpiar y recupera listado; orden reinicia página y paginar conserva filtros', async () => {
  const user = userEvent.setup(); mount('/vehiculos?q=sin-coincidencias&page=2');
  await screen.findByRole('heading', { name: 'No encontramos vehículos' });
  await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Limpiar filtros' }));
  await screen.findByRole('heading', { name: 'Toyota Yaris XS' });
  expect(screen.getByTestId('url').textContent).not.toContain('q=');
  await user.click(screen.getByRole('button', { name: 'Siguiente' }));
  await waitFor(() => expect(screen.getByTestId('url').textContent).toContain('page=2'));
  await user.selectOptions(screen.getByLabelText('Ordenar por'), 'price:desc');
  expect(screen.getByTestId('url').textContent).toContain('page=1');
  expect(screen.getByTestId('url').textContent).toContain('sortBy=price&sortOrder=desc');
});

test('carga, error y reintento recuperan la respuesta', async () => {
  let rejectRequest;
  publicApi.getVehicles.mockImplementationOnce(() => new Promise((resolve, reject) => { rejectRequest = reject; }));
  const user = userEvent.setup(); mount();
  expect(screen.getAllByRole('status').some((el) => el.textContent.includes('Cargando los vehículos'))).toBe(true);
  rejectRequest(new Error('controlled failure'));
  await screen.findByRole('alert');
  await user.click(screen.getByRole('button', { name: 'Reintentar' }));
  await screen.findByRole('heading', { name: 'Toyota Yaris XS' });
});

test('ficha muestra datos técnicos, cambia fotografía y mantiene texto ante imagen rota', async () => {
  const user = userEvent.setup(); mount('/vehiculos/17');
  await screen.findByText('Publicación #17');
  for (const label of ['Categoría', 'Condición', 'Año', 'Kilometraje', 'Combustible', 'Transmisión']) expect(screen.getByText(label)).toBeTruthy();
  expect(screen.getByText('$ 28.000.000')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Ver fotografía 2' }));
  const main = screen.getByRole('img', { name: 'Toyota Yaris XS', exact: true });
  expect(main.getAttribute('src')).toContain('yaris-side.jpg');
  fireEvent.error(main);
  expect(screen.getByRole('img', { name: 'Fotografía no disponible de Toyota Yaris XS' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Toyota Yaris XS' })).toBeTruthy();
});

test('tarjeta de usado muestra kilometraje junto a año, combustible y transmisión', () => {
  render(<MemoryRouter><VehicleCard vehicle={{ ...unit, condition: 'USED', mileage: 38000 }} /></MemoryRouter>);
  expect(screen.getByText('38.000 km')).toBeTruthy();
});

test('404 de ficha deja un enlace de regreso con filtros', async () => {
  publicApi.getVehicle.mockRejectedValueOnce(Object.assign(new Error(), { status: 404 }));
  mount('/vehiculos/999?q=Toyota&categoryId=16');
  await screen.findByRole('heading', { name: 'Información no disponible' });
  expect(screen.getByRole('link', { name: /Volver al catálogo/ }).getAttribute('href')).toContain('q=Toyota&categoryId=16');
});

test('información opcional ausente no crea rótulos ni enlaces; placeholder se identifica', () => {
  render(<><BusinessDetails business={{ address: 'Dirección de prueba', phone: 'Teléfono de prueba', email: 'demo@example.test', openingHours: 'Horario de prueba', whatsapp: null, instagram: '' }} /><VehicleImage src="https://placehold.co/test" name="Unidad" /></>);
  expect(screen.queryByText('Instagram')).toBeNull(); expect(screen.queryByText('WhatsApp')).toBeNull();
  expect(screen.getByText('Horario de prueba')).toBeTruthy();
  expect(screen.getByText('Fotografía de la unidad pendiente')).toBeTruthy();
});
