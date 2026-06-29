const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.get('/:username', userController.getUserData);
router.get('/:username/pdf', userController.downloadReport);

module.exports = router;
