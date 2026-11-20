module.exports = {
  async listPublic(req, res) { res.json({ data: await req.services.categoryService.list(true) }); },
  async listAdmin(req, res) { res.json({ data: await req.services.categoryService.list(false) }); },
  async create(req, res) { res.status(201).json({ data: await req.services.categoryService.create(req.validated.body) }); },
  async update(req, res) { res.json({ data: await req.services.categoryService.update(req.validated.id, req.validated.body) }); },
  async delete(req, res) { await req.services.categoryService.delete(req.validated.id); res.status(204).end(); },
};
