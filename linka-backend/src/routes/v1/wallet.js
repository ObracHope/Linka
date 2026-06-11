const express = require('express');
const { auth } = require('../../middleware/auth');
const paymentMethodsController = require('../../controllers/paymentMethodsController');

const router = express.Router();

router.get('/balance', auth, paymentMethodsController.getWalletBalance);
router.post('/deposit', auth, paymentMethodsController.walletDeposit);
router.post('/withdraw', auth, paymentMethodsController.walletWithdraw);

module.exports = router;
