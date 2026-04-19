const express = require('express');
const router = express.Router();
const c = require('../controllers/teamsController');
const auth = require('../middleware/auth');

router.get('/', auth, c.getTeams);
router.get('/:id', auth, c.getTeam);
router.post('/', auth, c.createTeam);
router.put('/:id', auth, c.updateTeam);
router.post('/:id/deploy', auth, c.deployTeam);
router.post('/:id/return', auth, c.returnTeam);

module.exports = router;
