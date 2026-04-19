const express = require('express');
const router = express.Router();
const c = require('../controllers/volunteersController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getVolunteers);
router.get('/:id', auth, c.getVolunteer);
router.post('/', auth, c.createVolunteer);
router.put('/:id', auth, c.updateVolunteer);
router.get('/:id/workload', auth, c.getWorkload);

module.exports = router;
