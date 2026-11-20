exports.getHealth = (req, res) => res.status(200).json({ data: { status: 'ok', service: 'tossi-motors-api' } });
