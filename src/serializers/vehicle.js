module.exports = function publicVehicle(value) {
  const row = typeof value.get === 'function' ? value.get({ plain: true }) : value;
  const fields = ['id', 'categoryId', 'brand', 'model', 'version', 'year', 'condition', 'description', 'fuelType', 'transmission', 'mileage', 'active', 'available', 'featured', 'createdAt', 'updatedAt'];
  const [whole, fraction = ''] = String(row.price).split('.');
  return {
    ...Object.fromEntries(fields.map((key) => [key, row[key]])),
    name: [row.brand, row.model, row.version].filter(Boolean).join(' ').trim().replace(/\s+/g, ' '),
    price: `${whole}.${fraction.padEnd(2, '0')}`,
    category: row.category ? { id: row.category.id, name: row.category.name, active: row.category.active } : null,
    images: [...(row.images || [])].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id).map((image) => ({
      id: image.id, vehicleId: image.vehicleId, imageUrl: image.imageUrl, imageType: image.imageType,
      displayOrder: image.displayOrder, isPrimary: image.displayOrder === 0,
      createdAt: image.createdAt, updatedAt: image.updatedAt,
    })),
  };
};
