const express = require('express');
const router = express.Router();
const c = require('../controllers/campsController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getCamps);
router.get('/:id', auth, c.getCamp);
router.post('/', auth, c.createCamp);
router.put('/:id', auth, c.updateCamp);
router.post('/:id/close', auth, c.closeCamp);
router.get('/:id/resources', auth, c.getCampResources);
router.get('/:id/victims', auth, c.getCampVictims);

module.exports = router;
