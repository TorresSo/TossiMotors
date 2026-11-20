const { Sequelize } = require('sequelize');
const defineModels = require('../src/models');
const CategoryRepository = require('../src/repositories/category-repository');
let sequelize, models, categories;
beforeEach(() => {
  sequelize = new Sequelize('unit', 'unit', 'dummy', { dialect: 'mssql', logging: false });
  models = defineModels(sequelize);
  categories = new CategoryRepository(models);
});
afterEach(async () => { jest.restoreAllMocks(); await sequelize.close(); });

test('SQL público filtra active y ordena; nombre se escapa como valor', async () => {
  const query = jest.spyOn(sequelize, 'query').mockResolvedValue([]);
  await categories.list(true);
  expect(query.mock.calls[0][0]).toContain('[Category].[active] = 1 ORDER BY [Category].[id] ASC');
  await categories.list(false);
  expect(query.mock.calls[1][0]).not.toContain(' WHERE ');
  await categories.findByName("O'Brien;--");
  expect(query.mock.calls[2][0]).toContain("[Category].[name] = N'O''Brien;--'");
});

test('lectura/escritura/borrado y conteo comparten transacción; no borra vehículos', async () => {
  const tx = { marker: 'transaction' };
  const update = jest.spyOn(models.Category, 'update').mockResolvedValue([1]);
  const find = jest.spyOn(models.Category, 'findByPk').mockResolvedValue({ id: 5 });
  const count = jest.spyOn(models.Vehicle, 'count').mockResolvedValue(1);
  const destroy = jest.spyOn(models.Category, 'destroy').mockResolvedValue(1);
  const vehicleDestroy = jest.spyOn(models.Vehicle, 'destroy');
  await categories.update(5, { active: false }, tx);
  await categories.countVehicles(5, tx);
  await categories.delete(5, tx);
  expect(update).toHaveBeenCalledWith({ active: false }, { where: { id: 5 }, transaction: tx });
  expect(find.mock.calls[0][1].transaction).toBe(tx);
  expect(count).toHaveBeenCalledWith({ where: { categoryId: 5 }, transaction: tx });
  expect(destroy).toHaveBeenCalledWith({ where: { id: 5 }, transaction: tx });
  expect(vehicleDestroy).not.toHaveBeenCalled();
});
