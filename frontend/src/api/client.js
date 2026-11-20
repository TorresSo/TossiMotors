export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = [], requestId } = {}) {
    super(message);
    this.name = 'ApiError';
    Object.assign(this, { status, code, details, requestId });
  }
}

export function createApiClient({ baseUrl = '/api', fetchImpl = globalThis.fetch } = {}) {
  return async function request(path, { access, token, method = 'GET', body, signal, expectedStatus } = {}) {
    if (!['public', 'bearer'].includes(access)) throw new TypeError('Declarar access: public o bearer.');
    if (!path.startsWith('/') || path.startsWith('//')) throw new TypeError('La ruta debe ser relativa a la API.');
    const headers = { Accept: 'application/json' };
    if (access === 'bearer') {
      if (!token) throw new ApiError('Necesitás iniciar sesión.', { status: 401, code: 'UNAUTHENTICATED' });
      headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetchImpl(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        method, headers, signal, credentials: 'omit',
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new ApiError('No pudimos conectar con el comercio. Intentá nuevamente.');
    }
    if (response.ok && expectedStatus && response.status !== expectedStatus) throw new ApiError('El servidor no confirmó la operación esperada.', { status: response.status, code: 'UNEXPECTED_STATUS' });
    if (response.status === 204) return { data: null };
    let payload;
    try { payload = await response.json(); }
    catch { throw new ApiError('El servicio no devolvió una respuesta válida.', { status: response.status, code: 'INVALID_RESPONSE' }); }
    if (!response.ok) {
      throw new ApiError(payload?.error?.message || 'No pudimos completar la solicitud.', {
        status: response.status, code: payload?.error?.code || 'HTTP_ERROR',
        details: payload?.error?.details || [], requestId: payload?.error?.requestId,
      });
    }
    if (!payload || !Object.hasOwn(payload, 'data')) throw new ApiError('La respuesta del servicio está incompleta.', { status: response.status, code: 'INVALID_RESPONSE' });
    return { data: payload.data, ...(payload.meta !== undefined ? { meta: payload.meta } : {}) };
  };
}
