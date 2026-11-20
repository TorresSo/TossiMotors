export const vehicleText = [['brand','Marca',80],['model','Modelo',100],['version','Versión (opcional)',100],['description','Descripción',4000],['fuelType','Combustible',40],['transmission','Transmisión',40]];
export function vehicleInput(values, includeImages) {
  const body = {}; const errors = {};
  for (const [field,,max] of vehicleText) {
    const text = ['brand','model','version'].includes(field) ? values[field].trim().replace(/\s+/g,' ') : values[field].trim();
    if ((!text && field !== 'version') || text.length > max || text.includes('\0')) errors[field] = `Completá con hasta ${max} caracteres.`;
    body[field] = text || null;
  }
  for (const [field,min,max] of [['categoryId',1,2147483647],['year',1,9999],['mileage',0,2147483647]]) {
    if (!/^\d+$/.test(String(values[field])) || Number(values[field]) < min || Number(values[field]) > max) errors[field] = `Ingresá un entero entre ${min} y ${max}.`;
    body[field] = Number(values[field]);
  }
  if (!['ZERO_KM','USED'].includes(values.condition)) errors.condition = 'Elegí la condición.';
  body.condition = values.condition;
  body.price = values.price.trim();
  if (!/^(0|[1-9]\d{0,9})\.\d{2}$/.test(body.price)) errors.price = 'Usá punto y dos decimales, entre 0.00 y 9999999999.99.';
  if (includeImages) {
    const urls = values.images.split('\n').map(url => url.trim()).filter(Boolean);
    if (urls.length < 1 || urls.length > 50) errors.images = 'Ingresá entre 1 y 50 URLs, una por línea.';
    else if (urls.some(value => { try { const url = new URL(value); return value.length > 2048 || value.includes('\0') || !/^https:\/\//i.test(value) || url.protocol !== 'https:' || !!url.username || !!url.password; } catch { return true; } })) errors.images = 'Cada imagen requiere una URL HTTPS absoluta, sin credenciales, de hasta 2048 caracteres.';
    body.images = urls.map(imageUrl => ({ imageUrl }));
  }
  return { body, errors };
}
