exports.register = async (req, res) => res.status(201).json({ data: await req.services.authService.register(req.validated) });
exports.login = async (req, res) => res.json({ data: await req.services.authService.login(req.validated) });
exports.logout = async (req, res) => {
  await req.services.authService.logout(req.auth);
  res.status(204).end();
};
exports.forgotPassword = async (req, res) => res.status(202).json({ data: await req.services.authService.forgotPassword(req.validated) });
exports.resetPassword = async (req, res) => res.json({ data: await req.services.authService.resetPassword(req.validated) });
exports.createAdmin = async (req, res) => res.status(201).json({ data: await req.services.authService.createAdmin(req.auth, req.validated) });
