const express = require('express');
const router = express.Router();
const c = require('../controllers/alertsController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getAlerts);
router.put('/:id', auth, c.resolveAlert);

module.exports = router;
