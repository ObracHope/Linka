const express = require('express');
const { z } = require('zod');
const validate = require('../../middleware/validation');
const authController = require('../../controllers/authController');

const router = express.Router();

const registerSchema = z.object({
  phone: z.string().min(9),
  email: z.string().email().optional(),
  password: z.string().min(8),
  full_name: z.string().min(2),
  role: z.enum(['buyer', 'seller', 'landlord', 'employer', 'freelancer']).optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
});

const otpSchema = z.object({
  phone: z.string().min(9),
  code: z.string().length(6),
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/verify-otp', validate(otpSchema), authController.verifyOtp);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authController.logout);

module.exports = router;
