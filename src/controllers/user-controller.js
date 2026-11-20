exports.getMe = async (req, res) => res.json({ data: await req.services.userService.getMe(req.auth) });
exports.updateMe = async (req, res) => res.json({ data: await req.services.userService.updateMe(req.auth, req.validated) });
