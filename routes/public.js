const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/', publicController.renderIndex);
router.post('/submit_feedback', publicController.submitFeedback);
router.get('/feedback', publicController.showFeedback);

module.exports = router;
