import { createApiClient } from './client.js';
export const request = createApiClient({ baseUrl: import.meta.env?.VITE_API_BASE_URL || '/api' });
export const login = (body) => request('/auth/login', { access: 'public', method: 'POST', body, expectedStatus: 200 });
export const createQuery = (body) => request('/queries', { access: 'public', method: 'POST', body, expectedStatus: 201 });
