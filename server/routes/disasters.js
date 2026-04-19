const express = require('express');
const router = express.Router();
const c = require('../controllers/disastersController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getDisasters);
router.get('/:id', auth, c.getDisaster);
router.get('/:id/stats', auth, c.getDisasterStats);
router.post('/', auth, c.createDisaster);
router.put('/:id', auth, c.updateDisaster);
router.post('/:id/close', auth, c.closeDisaster);

module.exports = router;
