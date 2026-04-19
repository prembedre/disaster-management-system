const express = require('express');
const router = express.Router();
const c = require('../controllers/donationsController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getDonations);
router.get('/:id', auth, c.getDonation);
router.post('/', auth, c.createDonation);
router.post('/:id/acknowledge', auth, c.acknowledgeDonation);
router.get('/summary/:disasterId', auth, c.getDonationSummary);

module.exports = router;
