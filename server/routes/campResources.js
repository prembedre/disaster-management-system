const express = require('express');
const router = express.Router();
const c = require('../controllers/resourcesController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getCampResources);
router.post('/:campId/:resourceId/restock', auth, c.restockResource);

module.exports = router;
