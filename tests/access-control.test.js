const request = require('supertest');
const fixture = require('./helpers/category-fixture');
const routes = [
  ['post', '/auth/logout'], ['get', '/users/me'], ['patch', '/users/me'], ['post', '/admin/users'],
  ['get', '/admin/categories'], ['post', '/admin/categories'], ['patch', '/admin/categories/999'], ['delete', '/admin/categories/999'],
  ['get', '/admin/vehicles'], ['get', '/admin/vehicles/999'], ['post', '/vehicles'], ['patch', '/vehicles/999'],
  ['patch', '/vehicles/999/active'], ['patch', '/vehicles/999/availability'], ['delete', '/vehicles/999'],
  ['get', '/queries'], ['get', '/queries/999'], ['patch', '/queries/999/status'], ['delete', '/queries/999'],
  ['post', '/admin/business'], ['patch', '/admin/business'],
];

test.each(routes)('%s %s exige identidad vigente y ADMIN antes del recurso/body', async (method, path) => {
  const f = await fixture();
  const invoke = (token) => {
    const req = request(f.app)[method](`/api${path}`);
    return token ? req.set('Authorization', token) : req;
  };
  await invoke().expect(401);
  await invoke('Bearer invalid').expect(401);
  f.state.users[0].tokenVersion++;
  await invoke(f.authorization).expect(401);
  f.state.users[0].tokenVersion--;
  f.state.users[0].role = 'VIEWER'; // Identidad de prueba; no modifica el enum SQL.
  await invoke(f.authorization).expect(403);
  expect(f.unitOfWork.run).not.toHaveBeenCalled();
});
