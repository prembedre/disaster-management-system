const express = require('express');
const router = express.Router();
const c = require('../controllers/reportsController');
const auth = require('../middleware/auth');

router.get('/disaster/:disasterId', auth, c.getDisasterReport);
router.get('/camp/:campId', auth, c.getCampReport);
router.get('/resources/:disasterId', auth, c.getResourceReport);

module.exports = router;
