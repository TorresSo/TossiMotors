module.exports = {
  async list(req, res) { res.json(await req.services.vehicleService.list(req.validated.filters, req.auth)); },
  async get(req, res) { res.json({ data: await req.services.vehicleService.get(req.validated.id, req.auth) }); },
  async create(req, res) { res.status(201).json({ data: await req.services.vehicleService.create(req.validated.body) }); },
  async update(req, res) { res.json({ data: await req.services.vehicleService.update(req.validated.id, req.validated.body) }); },
  async delete(req, res) { await req.services.vehicleService.delete(req.validated.id); res.status(204).end(); },
};
