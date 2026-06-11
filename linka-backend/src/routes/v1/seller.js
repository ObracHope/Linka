const express = require('express');
const { auth, requireRole } = require('../../middleware/auth');
const sellerController = require('../../controllers/sellerController');

const router = express.Router();

router.get('/dashboard', auth, requireRole('admin', 'seller', 'landlord', 'employer', 'freelancer', 'buyer'), sellerController.getDashboard);

module.exports = router;
