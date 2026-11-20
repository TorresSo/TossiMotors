module.exports = {
  async get(req, res) { res.json({ data: await req.services.businessInfoService.get() }); },
  async create(req, res) { res.status(201).json({ data: await req.services.businessInfoService.create(req.validated.body) }); },
  async update(req, res) { res.json({ data: await req.services.businessInfoService.update(req.validated.body) }); },
};
