const jwt = require('jsonwebtoken');
const { randomBytes, createHash, randomUUID } = require('node:crypto');

function createTokens(config) {
  return {
    expiresIn: config.expiresIn,
    sign(user) {
      return jwt.sign({ tokenVersion: user.tokenVersion }, config.secret, {
        algorithm: 'HS256', subject: String(user.id), issuer: config.issuer,
        audience: config.audience, expiresIn: config.expiresIn, jwtid: randomUUID(),
      });
    },
    verify(token) {
      const claims = jwt.verify(token, config.secret, { algorithms: ['HS256'], issuer: config.issuer, audience: config.audience });
      if (typeof claims !== 'object' || !/^[1-9]\d*$/.test(claims.sub || '') || !Number.isSafeInteger(Number(claims.sub)) ||
          !Number.isInteger(claims.tokenVersion) || claims.tokenVersion < 0 || !Number.isInteger(claims.exp)) throw new Error('JWT inválido');
      return { id: Number(claims.sub), tokenVersion: claims.tokenVersion };
    },
    random: () => randomBytes(32).toString('hex'),
    hash: (token) => createHash('sha256').update(token, 'utf8').digest('hex'),
  };
}
module.exports = createTokens;
