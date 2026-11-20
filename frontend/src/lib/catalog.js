export const SORT_OPTIONS = [
  ['id:asc', 'Orden de publicación'], ['price:asc', 'Menor precio'],
  ['price:desc', 'Mayor precio'], ['year:desc', 'Más nuevos'], ['mileage:asc', 'Menor kilometraje'],
];
const positive = (value, max) => /^[1-9]\d*$/.test(value || '') && Number(value) <= max;
// Lista explícita del contrato: nunca propagamos active ni credenciales.
export function catalogParams(input = '') {
  const source = new URLSearchParams(input);
  const result = new URLSearchParams();
  const q = (source.get('q') || '').trim().replace(/\s+/g, ' ').slice(0, 200).replaceAll('\0', '');
  if (q) result.set('q', q);
  if (positive(source.get('categoryId'), 2147483647)) result.set('categoryId', source.get('categoryId'));
  if (['ZERO_KM', 'USED'].includes(source.get('condition'))) result.set('condition', source.get('condition'));
  if (['true', 'false'].includes(source.get('available'))) result.set('available', source.get('available'));
  result.set('page', positive(source.get('page'), 1000000) ? source.get('page') : '1');
  result.set('limit', '9');
  const sort = `${source.get('sortBy')}:${source.get('sortOrder')}`;
  const [sortBy, sortOrder] = (SORT_OPTIONS.some(([value]) => value === sort) ? sort : 'id:asc').split(':');
  result.set('sortBy', sortBy);
  result.set('sortOrder', sortOrder);
  return result;
}
export function changeCatalog(input, changes) {
  const params = catalogParams(input);
  for (const [key, value] of Object.entries(changes)) {
    if (value === '') params.delete(key);
    else params.set(key, String(value));
  }
  if (Object.keys(changes).some((key) => key !== 'page')) params.set('page', '1');
  return catalogParams(params);
}
export const catalogUrl = (params = '') => `/vehiculos?${catalogParams(params)}`;
export const vehicleUrl = (id, params = '') => `/vehiculos/${id}?${catalogParams(params)}`;
export const conditionLabel = (condition) => condition === 'ZERO_KM' ? '0 km' : 'Usado';
export const formatPrice = (price) => Number(price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function isPlaceholder(src) {
  try { return ['placehold.co', 'via.placeholder.com'].includes(new URL(src).hostname); }
  catch { return false; }
}
