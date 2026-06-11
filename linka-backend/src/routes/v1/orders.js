const express = require('express');
const { auth } = require('../../middleware/auth');
const orderController = require('../../controllers/orderController');
const paymentController = require('../../controllers/paymentController');

const router = express.Router();

router.post('/', auth, orderController.createOrder);
router.get('/', auth, orderController.listOrders);
router.get('/:id', auth, orderController.getOrder);
router.post('/:id/payment', auth, paymentController.initiatePayment);

module.exports = router;
