const AppError = require('../errors/app-error');

function assertVehicleImages(images) {
  if (!Array.isArray(images) || images.length === 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'El vehículo requiere al menos una imagen.');
  }
  for (const image of images) {
    const imageUrl = image?.imageUrl;
    let url;
    // URL también normaliza "https:host"; el texto persistido debe cumplir
    // el prefijo HTTPS absoluto exigido por el CHECK de SQL Server.
    try { if (typeof imageUrl === 'string' && /^https:\/\//i.test(imageUrl)) url = new URL(imageUrl); } catch { /* Rechazar abajo. */ }
    if (!url || url.protocol !== 'https:' || url.username || url.password) {
      throw new AppError(422, 'VALIDATION_ERROR', 'La imagen requiere una URL HTTPS válida sin credenciales.');
    }
  }
}
module.exports = { assertVehicleImages };
