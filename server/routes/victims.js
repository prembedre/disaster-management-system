const express = require('express');
const router = express.Router();
const c = require('../controllers/victimsController');
const auth = require('../middleware/auth');

router.get('/critical', auth, c.getCriticalVictims);
router.get('/', auth, c.getVictims);
router.get('/:id', auth, c.getVictim);
router.post('/', auth, c.createVictim);
router.put('/:id', auth, c.updateVictim);
router.delete('/:id', auth, c.deleteVictim);
router.post('/:id/transfer', auth, c.transferVictim);

module.exports = router;
