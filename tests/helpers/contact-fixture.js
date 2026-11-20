const vehicleFixture = require('./vehicle-fixture');
const QueryService = require('../../src/services/query-service');
const BusinessInfoService = require('../../src/services/business-info-service');

// HTTP y services reales, persistencia sustituida explícitamente.
module.exports = async function contactFixture() {
  const f = await vehicleFixture();
  const state = f.vehicleState;
  state.businessInfo = null;
  let nextId = 1;
  const copy = (row) => row ? structuredClone(row) : null;
  const join = (row) => row && copy({ ...row, vehicle: state.vehicles.find((v) => v.id === row.vehicleId) || null });
  const queries = {
    create: jest.fn(async (data) => {
      const row = { ...data, id: nextId++, createdAt: new Date(), updatedAt: new Date() };
      state.queries.push(row); return copy(row);
    }),
    findById: jest.fn(async (id) => join(state.queries.find((q) => q.id === id))),
    findConsultableVehicle: jest.fn(async (id) => f.vehicles.findById(id, true)),
    list: jest.fn(async (filters) => {
      const rows = state.queries.filter((q) => !filters.status || q.status === filters.status).map(join);
      rows.sort((a, b) => ((a[filters.sortBy] < b[filters.sortBy] ? -1 : a[filters.sortBy] > b[filters.sortBy] ? 1 : 0) * (filters.sortOrder === 'asc' ? 1 : -1)) || b.id - a.id);
      return { count: rows.length, rows: rows.slice((filters.page - 1) * filters.limit, filters.page * filters.limit) };
    }),
    updateStatus: jest.fn(async (id, status) => {
      const row = state.queries.find((q) => q.id === id);
      Object.assign(row, { status, updatedAt: new Date() }); return join(row);
    }),
    delete: jest.fn(async (id) => { state.queries = state.queries.filter((q) => q.id !== id); }),
  };
  const businessInfo = {
    find: jest.fn(async () => copy(state.businessInfo)),
    create: jest.fn(async (data) => {
      state.businessInfo = { ...data, id: 1, createdAt: new Date(), updatedAt: new Date() };
      return copy(state.businessInfo);
    }),
    update: jest.fn(async (data) => {
      Object.assign(state.businessInfo, data, { updatedAt: new Date() }); return copy(state.businessInfo);
    }),
  };
  f.services.queryService = new QueryService({ queries, unitOfWork: f.unitOfWork });
  f.services.businessInfoService = new BusinessInfoService({ businessInfo, unitOfWork: f.unitOfWork });
  return { ...f, queries, businessInfo };
};
