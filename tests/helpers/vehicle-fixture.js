const authFixture = require('./auth-fixture');
const VehicleService = require('../../src/services/vehicle-service');

module.exports = async function vehicleFixture() {
  const auth = authFixture();
  const user = { name: 'Ana', surname: 'Demo', email: 'ana@example.test', phone: '123', password: 'ContraseñaSegura123!' };
  await auth.services.authService.register(user);
  const login = await auth.services.authService.login({ email: user.email, password: user.password });
  const state = { vehicles: [], images: [], queries: [], categories: [{ id: 1, name: 'Autos', active: true }, { id: 2, name: 'SUV', active: true }, { id: 3, name: 'Oculta', active: false }] };
  let nextVehicleId = 1;
  let nextImageId = 1;
  let tail = Promise.resolve();
  const copy = (value) => value === undefined ? undefined : structuredClone(value);
  const joined = (row) => row && copy({ ...row, category: state.categories.find((c) => c.id === row.categoryId), images: state.images.filter((i) => i.vehicleId === row.id) });
  const unitOfWork = { run: jest.fn((resource, work) => {
    const run = tail.then(async () => {
      const before = copy(state);
      try { return await work({ resource }); }
      catch (error) { Object.assign(state, before); throw error; }
    });
    tail = run.catch(() => {});
    return run;
  }) };
  // Repositories sustitutos para HTTP/services; no acreditan el dialecto ni la FK real.
  const vehicles = {
    list: jest.fn(async (filters, publicOnly) => {
      let rows = state.vehicles.map(joined).filter((row) => !publicOnly || row.active && row.category.active);
      for (const key of ['categoryId', 'condition', 'available', 'active']) if (filters[key] !== undefined) rows = rows.filter((r) => r[key] === filters[key]);
      if (filters.q) rows = rows.filter((r) => [r.brand, r.model, r.version, r.description, [r.brand, r.model, r.version].filter(Boolean).join(' ')].some((v) => v?.toLowerCase().includes(filters.q.toLowerCase())));
      const compare = (a, b) => {
        const left = filters.sortBy === 'price' ? Number(a.price) : a[filters.sortBy];
        const right = filters.sortBy === 'price' ? Number(b.price) : b[filters.sortBy];
        return ((left < right ? -1 : left > right ? 1 : 0) * (filters.sortOrder === 'asc' ? 1 : -1)) || a.id - b.id;
      };
      rows.sort(compare);
      return { count: rows.length, rows: rows.slice((filters.page - 1) * filters.limit, filters.page * filters.limit) };
    }),
    findById: jest.fn(async (id, publicOnly) => {
      const row = joined(state.vehicles.find((v) => v.id === id));
      return row && (!publicOnly || row.active && row.category.active) ? row : null;
    }),
    findCategory: jest.fn(async (id) => copy(state.categories.find((c) => c.id === id))),
    create: jest.fn(async (data, images) => {
      const row = { ...data, id: nextVehicleId++, featured: false, createdAt: new Date(), updatedAt: new Date() };
      state.vehicles.push(row);
      images.forEach((i) => state.images.push({ ...i, id: nextImageId++, vehicleId: row.id }));
      return joined(row);
    }),
    update: jest.fn(async (id, data, images) => {
      const row = state.vehicles.find((v) => v.id === id);
      Object.assign(row, data);
      if (images !== undefined) {
        state.images = state.images.filter((i) => i.vehicleId !== id);
        images.forEach((i) => state.images.push({ ...i, id: nextImageId++, vehicleId: id }));
      }
      return joined(row);
    }),
    delete: jest.fn(async (id) => {
      state.vehicles = state.vehicles.filter((v) => v.id !== id);
      state.images = state.images.filter((i) => i.vehicleId !== id);
      state.queries.filter((q) => q.vehicleId === id).forEach((q) => { q.vehicleId = null; });
    }),
  };
  auth.services.vehicleService = new VehicleService({ vehicles, unitOfWork });
  return { ...auth, vehicleState: state, vehicles, unitOfWork, authorization: `Bearer ${login.accessToken}` };
};
