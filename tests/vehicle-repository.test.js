const { Sequelize, QueryTypes, TableHints } = require('sequelize');
const defineModels = require('../src/models');
const VehicleRepository = require('../src/repositories/vehicle-repository');
const UnitOfWork = require('../src/repositories/unit-of-work');
let sequelize;
let models;
let repository;
beforeEach(() => {
  sequelize = new Sequelize('unit', 'unit', 'dummy', { dialect: 'mssql', logging: false });
  models = defineModels(sequelize);
  repository = new VehicleRepository(models);
});
afterEach(async () => { jest.restoreAllMocks(); await sequelize.close(); });
const filters = { page: 2, limit: 3, sortBy: 'price', sortOrder: 'desc' };

test('SQL generado: búsqueda literal escapada, visibilidad, filtros y paginación sin multiplicar imágenes', async () => {
  const query = jest.spyOn(sequelize, 'query').mockImplementation(async (sql, options) => options.plain ? { count: 0 } : []);
  await repository.list({ ...filters, q: "100%_[x]' OR 1=1--", categoryId: 2, condition: 'USED', available: false }, true);
  const sql = query.mock.calls.map(([statement]) => statement).join('\n');
  expect(sql).toContain("CHARINDEX(N'100%_[x]'' OR 1=1--'");
  expect(sql).toContain('[Vehicle].[description]');
  expect(sql).toContain('CONCAT(');
  expect(sql).toContain('[category].[active] = 1');
  expect(sql).toContain('[Vehicle].[active] = 1');
  expect(sql).toContain('[Vehicle].[categoryId] = 2');
  expect(sql).toContain("[Vehicle].[condition] = N'USED'");
  expect(sql).toContain('[Vehicle].[available] = 0');
  expect(sql).toContain('ORDER BY [Vehicle].[price] DESC, [Vehicle].[id] ASC OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY');
  expect(sql).toContain('count(DISTINCT([Vehicle].[id]))');
  expect(sql).not.toContain('JOIN [dbo].[VehicleImages]');
});

test('detalle público y administrativo usan distintos predicados; categoría bloqueada en transacción', async () => {
  const query = jest.spyOn(sequelize, 'query').mockResolvedValue(null);
  await repository.findById(7, true);
  expect(query.mock.calls[0][0]).toContain('[Vehicle].[active] = 1');
  await repository.findById(7, false);
  expect(query.mock.calls[1][0]).not.toContain('[Vehicle].[active] = 1');
  const find = jest.spyOn(models.Category, 'findByPk').mockResolvedValue({ id: 1, active: true });
  const tx = { marker: 'transaction' };
  await repository.findCategory(1, tx);
  expect(find).toHaveBeenCalledWith(1, { transaction: tx, tableHint: TableHints.HOLDLOCK });
});

test('creación anidada y reemplazo de imágenes comparten exactamente la transacción', async () => {
  const tx = { marker: 'transaction' };
  const create = jest.spyOn(models.Vehicle, 'create').mockResolvedValue({ id: 7 });
  jest.spyOn(repository, 'findById').mockResolvedValue({ id: 7 });
  await repository.create({ brand: 'Toyota' }, [{ imageUrl: 'https://example.test/1', displayOrder: 0 }], tx);
  expect(create.mock.calls[0][1]).toMatchObject({ transaction: tx, include: [{ as: 'images' }] });
  const update = jest.spyOn(models.Vehicle, 'update').mockResolvedValue([1]);
  const destroy = jest.spyOn(models.VehicleImage, 'destroy').mockResolvedValue(2);
  const insert = jest.spyOn(models.VehicleImage, 'bulkCreate').mockResolvedValue([]);
  await repository.update(7, { brand: 'Honda' }, [{ imageUrl: 'https://example.test/2', displayOrder: 0 }], tx);
  expect(update.mock.calls[0][1]).toMatchObject({ transaction: tx });
  expect(destroy).toHaveBeenCalledWith({ where: { vehicleId: 7 }, transaction: tx });
  expect(insert).toHaveBeenCalledWith([{ vehicleId: 7, imageUrl: 'https://example.test/2', displayOrder: 0,
    createdAt: expect.any(Date), updatedAt: expect.any(Date) }], { transaction: tx, validate: true });
  expect(repository.findById).toHaveBeenLastCalledWith(7, false, tx);
});

test('unidad de trabajo usa bloqueo transaccional y propaga fallo para rollback administrado', async () => {
  const tx = { marker: 'transaction' };
  const transaction = jest.spyOn(sequelize, 'transaction').mockImplementation(async (options, work) => work(tx));
  const query = jest.spyOn(sequelize, 'query').mockResolvedValue([{ lockResult: 0 }]);
  const failure = new Error('fallo posterior');
  await expect(new UnitOfWork(sequelize).run('vehicle:7', async (received) => { expect(received).toBe(tx); throw failure; })).rejects.toBe(failure);
  expect(transaction).toHaveBeenCalled();
  expect(query.mock.calls[0][1]).toEqual({ replacements: { resource: 'TossiMotors:vehicle:7' }, transaction: tx, type: QueryTypes.SELECT });
  expect(query.mock.calls[0][0]).toContain("@LockOwner='Transaction'");
});
