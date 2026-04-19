const express = require('express');
const router = express.Router();
const c = require('../controllers/volunteersController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getAssignments);
router.post('/', auth, c.assignVolunteer);
router.post('/:id/complete', auth, c.completeAssignment);

module.exports = router;
