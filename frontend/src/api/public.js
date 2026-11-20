import { createApiClient } from './client.js';

// Las lecturas públicas nunca toman un token de la sesión.
export function createPublicApi(request) {
  return {
    getBusiness: (signal) => request('/business', { access: 'public', signal }),
    getCategories: (signal) => request('/categories', { access: 'public', signal }),
    getVehicles: (query, signal) => request(`/vehicles?${query}`, { access: 'public', signal }),
    getVehicle: (id, signal) => request(`/vehicles/${encodeURIComponent(id)}`, { access: 'public', signal }),
  };
}
export const publicApi = createPublicApi(createApiClient({ baseUrl: import.meta.env?.VITE_API_BASE_URL || '/api' }));
