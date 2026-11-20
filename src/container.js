const { getConnection } = require('./database/connection');
const { readAuthConfig } = require('./config/auth');
const defineModels = require('./models');
const UserRepository = require('./repositories/user-repository');
const ResetTokenRepository = require('./repositories/reset-token-repository');
const UnitOfWork = require('./repositories/unit-of-work');
const AuthService = require('./services/auth-service');
const UserService = require('./services/user-service');
const VehicleService = require('./services/vehicle-service');
const VehicleRepository = require('./repositories/vehicle-repository');
const QueryService = require('./services/query-service');
const QueryRepository = require('./repositories/query-repository');
const BusinessInfoService = require('./services/business-info-service');
const BusinessInfoRepository = require('./repositories/business-info-repository');
const CategoryService = require('./services/category-service');
const CategoryRepository = require('./repositories/category-repository');
const createPasswords = require('./infrastructure/security/passwords');
const createTokens = require('./infrastructure/security/tokens');
const createEmailSender = require('./infrastructure/email/smtp-sender');

function createServices({ sequelize, config, emailSender, passwords, logger = console }) {
  const models = defineModels(sequelize);
  const shared = {
    users: new UserRepository(models.User), resets: new ResetTokenRepository(models.PasswordResetToken),
    unitOfWork: new UnitOfWork(sequelize), passwords: passwords || createPasswords(config.bcryptRounds),
  };
  return {
    authService: new AuthService({ ...shared, tokens: createTokens(config.jwt), resetLifetimeMs: config.resetLifetimeMs,
      emailSender: emailSender || createEmailSender(config.smtp), logger }),
    userService: new UserService(shared),
    categoryService: new CategoryService({ categories: new CategoryRepository(models), unitOfWork: shared.unitOfWork }),
    vehicleService: new VehicleService({ vehicles: new VehicleRepository(models), unitOfWork: shared.unitOfWork }),
    queryService: new QueryService({ queries: new QueryRepository(models), unitOfWork: shared.unitOfWork }),
    businessInfoService: new BusinessInfoService({ businessInfo: new BusinessInfoRepository(models.BusinessInfo), unitOfWork: shared.unitOfWork }),
  };
}
let services;
function getServices() {
  if (!services) services = createServices({ sequelize: getConnection(), config: readAuthConfig() });
  return services;
}
module.exports = { getServices, createServices };
