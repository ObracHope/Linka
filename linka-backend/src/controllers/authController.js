const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');

const signTokens = (user) => {
  const payload = { id: user.id, role: user.role };
  const access_token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  });
  const refresh_token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { access_token, refresh_token, expires_in: 86400 };
};

exports.register = async (req, res) => {
  const { phone, email, password, full_name, role = 'buyer' } = req.body;

  const existing = await db.query('SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND email = $2)', [
    phone,
    email || null,
  ]);
  if (existing.rows.length) {
    return apiResponse(res, { status: 400, success: false, message: 'Phone or email already registered' });
  }

  const password_hash = await bcrypt.hash(password, 12);
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expires_at = new Date(Date.now() + 10 * 60 * 1000);

  const userResult = await db.query(
    `INSERT INTO users (phone, email, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, phone, full_name, role`,
    [phone, email || null, password_hash, full_name, role]
  );

  await db.query(
    `INSERT INTO otp_codes (phone, email, code, purpose, expires_at)
     VALUES ($1, $2, $3, 'registration', $4)`,
    [phone, email || null, code, expires_at]
  );

  // TODO: integrate Africa's Talking SMS
  if (process.env.NODE_ENV === 'development') {
    console.log(`[DEV] OTP for ${phone}: ${code}`);
  }

  return apiResponse(res, {
    status: 201,
    message: 'OTP sent to your phone',
    data: { user_id: userResult.rows[0].id, expires_in: 600 },
  });
};

exports.verifyOtp = async (req, res) => {
  const { phone, code } = req.body;

  const otpResult = await db.query(
    `SELECT * FROM otp_codes
     WHERE phone = $1 AND code = $2 AND purpose = 'registration' AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone, code]
  );

  if (!otpResult.rows.length) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid or expired OTP' });
  }

  const userResult = await db.query(
    `UPDATE users SET is_verified = TRUE, verification_level = 1, updated_at = NOW()
     WHERE phone = $1 RETURNING id, phone, full_name, role, is_verified`,
    [phone]
  );

  const tokens = signTokens(userResult.rows[0]);
  return apiResponse(res, {
    data: { ...tokens, user: userResult.rows[0] },
    message: 'Account verified successfully',
  });
};

exports.login = async (req, res) => {
  const { identifier, password } = req.body;

  const userResult = await db.query(
    `SELECT * FROM users WHERE (phone = $1 OR email = $1) AND is_active = TRUE LIMIT 1`,
    [identifier]
  );

  if (!userResult.rows.length) {
    return apiResponse(res, { status: 401, success: false, message: 'Invalid credentials' });
  }

  const user = userResult.rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return apiResponse(res, { status: 401, success: false, message: 'Invalid credentials' });
  }

  await db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
  const tokens = signTokens(user);

  return apiResponse(res, {
    data: {
      ...tokens,
      user: {
        id: user.id,
        full_name: user.full_name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
      },
    },
  });
};

exports.logout = async (_req, res) => {
  return apiResponse(res, { message: 'Logged out successfully' });
};
