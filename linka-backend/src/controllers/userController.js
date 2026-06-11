const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');

exports.getMe = async (req, res) => {
  const result = await db.query(
    `SELECT id, phone, email, full_name, avatar_url, bio, location, role,
            verification_level, is_verified, rating, total_reviews, wallet_balance, created_at
     FROM users WHERE id = $1`,
    [req.userId]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'User not found' });
  }

  return apiResponse(res, { data: result.rows[0] });
};

exports.updateMe = async (req, res) => {
  const { full_name, bio, location, avatar_url, email } = req.body;

  const result = await db.query(
    `UPDATE users SET
       full_name = COALESCE($1, full_name),
       bio = COALESCE($2, bio),
       location = COALESCE($3, location),
       avatar_url = COALESCE($4, avatar_url),
       email = COALESCE($5, email),
       updated_at = NOW()
     WHERE id = $6 RETURNING id, full_name, bio, location, avatar_url, email`,
    [full_name, bio, location, avatar_url, email, req.userId]
  );

  return apiResponse(res, { data: result.rows[0], message: 'Profile updated' });
};

exports.getPublicProfile = async (req, res) => {
  const result = await db.query(
    `SELECT id, full_name, avatar_url, rating, total_reviews, is_verified, created_at
     FROM users WHERE id = $1 AND is_active = TRUE`,
    [req.params.id]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'User not found' });
  }

  return apiResponse(res, { data: result.rows[0] });
};
