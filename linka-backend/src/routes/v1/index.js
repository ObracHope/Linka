const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./users');
const productRoutes = require('./products');
const orderRoutes = require('./orders');
const housingRoutes = require('./housing');
const propertyRoutes = require('./properties');
const jobRoutes = require('./jobs');
const paymentRoutes = require('./payments');
const checkoutRoutes = require('./checkout');
const walletRoutes = require('./wallet');
const sellerRoutes = require('./seller');
const adminRoutes = require('./admin');
const uploadRoutes = require('./uploads');
const locationRoutes = require('./locations');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/wallet', walletRoutes);
router.use('/properties', propertyRoutes);
router.use('/locations', locationRoutes);
router.use('/', housingRoutes);
router.use('/jobs', jobRoutes);
router.use('/seller', sellerRoutes);
router.use('/admin', adminRoutes);
router.use('/uploads', uploadRoutes);

module.exports = router;
