const express = require('express');
const { auth } = require('../../middleware/auth');
const paymentMethodsController = require('../../controllers/paymentMethodsController');

const router = express.Router();

router.post('/', auth, paymentMethodsController.checkout);

module.exports = router;
