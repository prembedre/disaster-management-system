const express = require('express');
const router = express.Router();
const c = require('../controllers/resourcesController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getDistributions);
router.post('/', auth, c.distributeToVictim);

module.exports = router;
