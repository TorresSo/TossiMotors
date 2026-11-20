const contactFixture = require('./contact-fixture');
const CategoryService = require('../../src/services/category-service');

module.exports = async function categoryFixture() {
  const f = await contactFixture();
  const state = f.vehicleState;
  let nextId = 4;
  const copy = (row) => row ? structuredClone(row) : null;
  const categories = {
    list: jest.fn(async (publicOnly) => state.categories.filter((c) => !publicOnly || c.active).map(copy)),
    findById: jest.fn(async (id) => copy(state.categories.find((c) => c.id === id))),
    findByName: jest.fn(async (name) => copy(state.categories.find((c) => c.name.toLowerCase() === name.toLowerCase()))),
    countVehicles: jest.fn(async (id) => state.vehicles.filter((v) => v.categoryId === id).length),
    create: jest.fn(async (data) => {
      const row = { ...data, id: nextId++, createdAt: new Date(), updatedAt: new Date() };
      state.categories.push(row); return copy(row);
    }),
    update: jest.fn(async (id, data) => {
      const row = state.categories.find((c) => c.id === id);
      Object.assign(row, data, { updatedAt: new Date() }); return copy(row);
    }),
    delete: jest.fn(async (id) => { state.categories = state.categories.filter((c) => c.id !== id); }),
  };
  f.services.categoryService = new CategoryService({ categories, unitOfWork: f.unitOfWork });
  return { ...f, categories };
};
