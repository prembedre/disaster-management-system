const express = require('express');
const router = express.Router();
const c = require('../controllers/resourcesController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getResources);
router.post('/allocate-by-priority', auth, c.allocateResourcesByPriority);
router.get('/shortages', auth, c.getShortages);

module.exports = router;
