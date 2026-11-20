const router = require('express').Router();
const { getHealth } = require('../controllers/health-controller');
const { empty } = require('../validators/auth');
router.get('/health', empty(), getHealth);
module.exports = router;
