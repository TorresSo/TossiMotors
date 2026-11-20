module.exports = {
  async create(req, res) { res.status(201).json({ data: await req.services.queryService.create(req.validated.body) }); },
  async list(req, res) { res.json(await req.services.queryService.list(req.validated.filters)); },
  async get(req, res) { res.json({ data: await req.services.queryService.get(req.validated.id) }); },
  async updateStatus(req, res) { res.json({ data: await req.services.queryService.updateStatus(req.validated.id, req.validated.body.status) }); },
  async delete(req, res) { await req.services.queryService.delete(req.validated.id); res.status(204).end(); },
};
