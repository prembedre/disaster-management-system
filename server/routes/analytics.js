const express = require('express');
const router = express.Router();
const c = require('../controllers/reportsController');
const auth = require('../middleware/auth');

router.get('/dashboard', auth, c.getDashboardAnalytics);

module.exports = router;
