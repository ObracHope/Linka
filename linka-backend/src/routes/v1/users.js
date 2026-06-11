const express = require('express');
const { auth } = require('../../middleware/auth');
const userController = require('../../controllers/userController');

const router = express.Router();

router.get('/me', auth, userController.getMe);
router.put('/me', auth, userController.updateMe);
router.get('/:id', userController.getPublicProfile);

module.exports = router;
