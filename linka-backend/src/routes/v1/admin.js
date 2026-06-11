const express = require('express');
const { auth, requireRole } = require('../../middleware/auth');
const adminController = require('../../controllers/adminController');

const router = express.Router();

router.use(auth, requireRole('admin'));

router.get('/analytics/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.put('/users/:id/suspend', adminController.suspendUser);
router.put('/users/:id/activate', adminController.activateUser);
router.get('/transactions', adminController.listTransactions);
router.get('/products', adminController.listProductsModeration);
router.put('/products/:id/status', adminController.updateProductStatus);

module.exports = router;
