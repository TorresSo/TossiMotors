const { QueryTypes, Transaction } = require('sequelize');
const AppError = require('../errors/app-error');

class UnitOfWork {
  constructor(sequelize) { this.sequelize = sequelize; }
  // Un mismo recurso serializa mutaciones sensibles entre procesos del backend.
  // El bloqueo pertenece a la transacción y se libera tanto en COMMIT como ROLLBACK.
  run(resource, work) {
    return this.sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED }, async (transaction) => {
      const [result] = await this.sequelize.query(`
        DECLARE @result INT;
        EXEC @result = sys.sp_getapplock @Resource=:resource, @LockMode='Exclusive',
          @LockOwner='Transaction', @LockTimeout=10000;
        SELECT @result AS lockResult;`, {
        replacements: { resource: `TossiMotors:${resource}` }, transaction, type: QueryTypes.SELECT,
      });
      if (!result || result.lockResult < 0) throw new AppError(503, 'DEPENDENCY_UNAVAILABLE', 'No fue posible completar la operación.');
      return work(transaction);
    });
  }
}
module.exports = UnitOfWork;
