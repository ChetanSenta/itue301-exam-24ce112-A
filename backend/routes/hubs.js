const router = require('express').Router();
const { list, toggle } = require('../controllers/hubController');
const guard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
router.get('/', list);
router.patch('/:id', guard, authorize('agent'), toggle);
module.exports = router;
