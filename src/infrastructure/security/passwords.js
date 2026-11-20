const bcrypt = require('bcrypt');
const { randomBytes } = require('node:crypto');

function createPasswords(rounds = 12) {
  // El login de cuenta inexistente también realiza una comparación bcrypt.
  const dummyHash = bcrypt.hash(randomBytes(32).toString('hex'), rounds);
  return {
    hash: (password) => bcrypt.hash(password, rounds),
    async verify(password, hash) { return bcrypt.compare(password, hash || await dummyHash); },
  };
}
module.exports = createPasswords;
