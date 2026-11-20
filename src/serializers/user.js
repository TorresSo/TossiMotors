module.exports = function publicUser(user) {
  const { id, name, surname, email, phone, role, active, createdAt, updatedAt } = user;
  return { id, name, surname, email, phone, role, active, createdAt, updatedAt };
};
