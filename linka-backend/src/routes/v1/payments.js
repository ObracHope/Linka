const express = require('express');
const { auth, requireRole } = require('../../middleware/auth');
const paymentController = require('../../controllers/paymentController');
const paymentMethodsController = require('../../controllers/paymentMethodsController');

const router = express.Router();

router.get('/methods', paymentMethodsController.getPaymentMethods);

router.post('/mobile-money/initiate', auth, paymentMethodsController.initiateMobileMoney);
router.post('/halopesa/initiate', auth, paymentMethodsController.initiateHalopesa);
router.post('/mix/initiate', auth, paymentMethodsController.initiateMix);
router.post('/bank/generate-control-number', auth, paymentMethodsController.generateBankControlNumber);
router.post('/bank/confirm', auth, requireRole('admin'), paymentMethodsController.confirmBankPayment);
router.get('/bank/check-status/:control_number', paymentMethodsController.checkBankStatus);
router.post('/cash/initiate', auth, paymentMethodsController.initiateCash);
router.post('/cash/confirm', auth, requireRole('admin', 'seller'), paymentMethodsController.confirmCash);
router.post('/wallet/pay', auth, paymentMethodsController.walletPay);

router.get('/:id/status', auth, paymentController.getPaymentStatus);

module.exports = router;
