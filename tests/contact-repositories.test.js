const { Sequelize, TableHints } = require('sequelize');
const defineModels = require('../src/models');
const QueryRepository = require('../src/repositories/query-repository');
const BusinessInfoRepository = require('../src/repositories/business-info-repository');
let sequelize, models, queries, business;
beforeEach(() => {
  sequelize = new Sequelize('unit', 'unit', 'dummy', { dialect: 'mssql', logging: false });
  models = defineModels(sequelize);
  queries = new QueryRepository(models);
  business = new BusinessInfoRepository(models.BusinessInfo);
});
afterEach(async () => { jest.restoreAllMocks(); await sequelize.close(); });

test('SQL MSSQL de listado: filtro, orden, paginación y LEFT JOIN conservan consultas desvinculadas', async () => {
  const query = jest.spyOn(sequelize, 'query').mockImplementation(async (sql, options) => options.plain ? { count: 0 } : []);
  await queries.list({ status: 'READ', page: 2, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' });
  const sql = query.mock.calls.map(([statement]) => statement).join('\n');
  expect(sql).toContain("[Query].[status] = N'READ'");
  expect(sql).toContain('LEFT OUTER JOIN [dbo].[Vehicles]');
  expect(sql).toContain('ORDER BY [Query].[createdAt] DESC, [Query].[id] DESC OFFSET 5 ROWS FETCH NEXT 5 ROWS ONLY');
  expect(sql).not.toContain('[vehicle].[description]');
});

test('vínculo retiene locks de vehículo/categoría hasta COMMIT y rechaza invisibles', async () => {
  const tx = { marker: 'tx' };
  const vehicle = jest.spyOn(models.Vehicle, 'findByPk').mockResolvedValue({ id: 7, active: true, categoryId: 2 });
  const category = jest.spyOn(models.Category, 'findByPk').mockResolvedValue({ id: 2, active: true });
  expect(await queries.findConsultableVehicle(7, tx)).toMatchObject({ id: 7 });
  for (const call of [vehicle.mock.calls[0], category.mock.calls[0]]) expect(call[1]).toMatchObject({ transaction: tx, tableHint: TableHints.HOLDLOCK });
  category.mockResolvedValueOnce({ active: false });
  expect(await queries.findConsultableVehicle(7, tx)).toBeNull();
  vehicle.mockResolvedValueOnce(null);
  expect(await queries.findConsultableVehicle(7, tx)).toBeNull();
});

test('escritura, lectura posterior y eliminación Query usan la misma transacción y sólo status es editable', async () => {
  const tx = { marker: 'tx' };
  const insert = jest.spyOn(models.Query, 'create').mockResolvedValue({ id: 7 });
  const update = jest.spyOn(models.Query, 'update').mockResolvedValue([1]);
  const find = jest.spyOn(models.Query, 'findByPk').mockResolvedValue({ id: 7, status: 'READ' });
  const destroy = jest.spyOn(models.Query, 'destroy').mockResolvedValue(1);
  await queries.create({ name: 'Ana', status: 'PENDING' }, tx);
  expect(insert.mock.calls[0][1]).toEqual({ transaction: tx });
  expect(await queries.updateStatus(7, 'READ', tx)).toMatchObject({ id: 7, status: 'READ' });
  expect(update).toHaveBeenCalledWith({ status: 'READ' }, { where: { id: 7 }, transaction: tx });
  expect(find.mock.calls[0][1]).toMatchObject({ transaction: tx });
  await queries.delete(7, tx);
  expect(destroy).toHaveBeenCalledWith({ where: { id: 7 }, transaction: tx });
});

test('BusinessInfo fija id=1, actualiza ese registro y relee en la misma transacción', async () => {
  const tx = { marker: 'tx' };
  const insert = jest.spyOn(models.BusinessInfo, 'create').mockResolvedValue({ id: 1 });
  const update = jest.spyOn(models.BusinessInfo, 'update').mockResolvedValue([1]);
  const find = jest.spyOn(models.BusinessInfo, 'findByPk').mockResolvedValue({ id: 1, phone: '123' });
  await business.create({ id: 99, businessName: 'Tossi' }, tx);
  expect(insert).toHaveBeenCalledWith({ id: 1, businessName: 'Tossi' }, { transaction: tx });
  await business.update({ phone: '123' }, tx);
  expect(update).toHaveBeenCalledWith({ phone: '123' }, { where: { id: 1 }, transaction: tx });
  expect(find.mock.calls[0][0]).toBe(1);
  expect(find.mock.calls[0][1].transaction).toBe(tx);
});
