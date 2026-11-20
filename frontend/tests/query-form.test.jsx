import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QueryForm from '../src/components/QueryForm.jsx';
import * as api from '../src/api/session.js';

beforeEach(() => vi.spyOn(api, 'createQuery').mockResolvedValue({ data: { id: 75, status: 'PENDING' } }));
afterEach(cleanup);
async function fill(user, email = 'demo@example.test') {
  await user.type(screen.getByLabelText('Mensaje *'), 'Primero escribo mi mensaje.');
  await user.type(screen.getByLabelText('Nombre *'), 'Visitante de ensayo');
  await user.type(screen.getByLabelText('Email *'), email);
  if (!screen.getByLabelText('Asunto *').value) await user.type(screen.getByLabelText('Asunto *'), 'Consulta de ensayo');
}
test('corrige email conservando mensaje y vehículo; no envía status ni teléfono vacío', async () => {
  const user = userEvent.setup(); render(<QueryForm vehicle={{ id: 17, name: 'Toyota Yaris XS' }} />);
  await fill(user, 'incorrecto'); await user.click(screen.getByRole('button', { name: 'Enviar consulta' }));
  expect(api.createQuery).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Email *').getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByLabelText('Mensaje *').value).toBe('Primero escribo mi mensaje.');
  await user.clear(screen.getByLabelText('Email *')); await user.type(screen.getByLabelText('Email *'), 'demo@example.test');
  await user.click(screen.getByRole('button', { name: 'Enviar consulta' }));
  await screen.findByText('#75');
  const body = api.createQuery.mock.calls[0][0];
  expect(body.vehicleId).toBe(17); expect(body.message).toBe('Primero escribo mi mensaje.');
  expect(body).not.toHaveProperty('status'); expect(body).not.toHaveProperty('phone');
});
test('error backend junto al campo y valores conservados; consulta general sin vehicleId', async () => {
  api.createQuery.mockRejectedValueOnce({ status: 400, message: 'Revisá los campos.', details: [{ field: 'email', message: 'Email rechazado por servidor.' }] });
  const user = userEvent.setup(); render(<QueryForm />); await fill(user);
  await user.click(screen.getByRole('button', { name: 'Enviar consulta' }));
  await screen.findByText('Email rechazado por servidor.');
  expect(screen.getByLabelText('Mensaje *').value).toBe('Primero escribo mi mensaje.');
  expect(api.createQuery.mock.calls[0][0]).not.toHaveProperty('vehicleId');
  expect(screen.queryByText('Consulta enviada correctamente')).toBeNull();
});
test('bloquea dos submits mientras espera y no anticipa éxito', async () => {
  let finish;
  api.createQuery.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const user = userEvent.setup(); render(<QueryForm />); await fill(user);
  const form = screen.getByLabelText('Nombre *').closest('form');
  fireEvent.submit(form); fireEvent.submit(form);
  expect(api.createQuery).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Enviando…' }).disabled).toBe(true);
  expect(screen.queryByText('Consulta enviada correctamente')).toBeNull();
  finish({ data: { id: 76, status: 'PENDING' } }); await screen.findByText('#76');
});
test('fallo de red conserva texto y avisa resultado incierto', async () => {
  api.createQuery.mockRejectedValueOnce({ status: 0, message: 'Fallo de red' });
  const user = userEvent.setup(); render(<QueryForm />); await fill(user);
  await user.click(screen.getByRole('button', { name: 'Enviar consulta' }));
  await screen.findByText(/No pudimos confirmar el envío/);
  expect(screen.getByLabelText('Mensaje *').value).toBe('Primero escribo mi mensaje.');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar consulta' }).disabled).toBe(false));
});
