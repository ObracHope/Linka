const db = require('../config/database');
const { paginate, apiResponse } = require('../utils/helpers');

exports.getDashboard = async (_req, res) => {
  const [users, orders, payments, products] = await Promise.all([
    db.query(`SELECT COUNT(*) AS total FROM users WHERE is_active = TRUE`),
    db.query(`SELECT COUNT(*) AS total, COALESCE(SUM(total_amount), 0) AS gmv FROM orders WHERE payment_status = 'paid'`),
    db.query(`SELECT COUNT(*) AS total, COALESCE(SUM(amount), 0) AS volume FROM payments WHERE status = 'success'`),
    db.query(`SELECT COUNT(*) AS total FROM products WHERE status = 'active'`),
  ]);

  const recentTransactions = await db.query(
    `SELECT p.id, p.amount, p.provider, p.status, p.transaction_id, p.created_at,
            o.order_number, u.full_name AS user_name
     FROM payments p
     LEFT JOIN orders o ON o.id = p.order_id
     LEFT JOIN users u ON u.id = p.user_id
     ORDER BY p.created_at DESC LIMIT 15`
  );

  const usersByRole = await db.query(
    `SELECT role, COUNT(*) AS count FROM users WHERE is_active = TRUE GROUP BY role ORDER BY count DESC`
  );

  const revenueByMonth = await db.query(
    `SELECT TO_CHAR(created_at, 'YYYY-MM') AS month, COALESCE(SUM(commission_amount), 0) AS revenue
     FROM orders WHERE payment_status = 'paid' AND created_at > NOW() - INTERVAL '6 months'
     GROUP BY month ORDER BY month`
  );

  return apiResponse(res, {
    data: {
      kpis: {
        total_users: parseInt(users.rows[0].total, 10),
        total_orders: parseInt(orders.rows[0].total, 10),
        gmv: parseFloat(orders.rows[0].gmv),
        successful_payments: parseInt(payments.rows[0].total, 10),
        payment_volume: parseFloat(payments.rows[0].volume),
        active_listings: parseInt(products.rows[0].total, 10),
      },
      users_by_role: usersByRole.rows,
      revenue_by_month: revenueByMonth.rows,
      recent_transactions: recentTransactions.rows,
    },
  });
};

exports.listUsers = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const { role, status } = req.query;

  const conditions = ['1=1'];
  const params = [];
  let i = 1;

  if (role) {
    conditions.push(`role = $${i++}`);
    params.push(role);
  }
  if (status === 'suspended') {
    conditions.push('is_active = FALSE');
  } else if (status === 'active') {
    conditions.push('is_active = TRUE');
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM users ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT id, phone, email, full_name, role, is_verified, is_active, rating, wallet_balance, created_at, last_login
     FROM users ${where}
     ORDER BY created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  return apiResponse(res, {
    data: { users: result.rows },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.suspendUser = async (req, res) => {
  const { reason, duration_days } = req.body;

  if (req.params.id === req.userId) {
    return apiResponse(res, { status: 400, success: false, message: 'Cannot suspend your own account' });
  }

  const result = await db.query(
    `UPDATE users SET is_active = FALSE, updated_at = NOW()
     WHERE id = $1 RETURNING id, full_name, phone, is_active`,
    [req.params.id]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'User not found' });
  }

  return apiResponse(res, {
    data: result.rows[0],
    message: `User suspended${reason ? `: ${reason}` : ''}${duration_days ? ` (${duration_days} days)` : ''}`,
  });
};

exports.activateUser = async (req, res) => {
  const result = await db.query(
    `UPDATE users SET is_active = TRUE, updated_at = NOW()
     WHERE id = $1 RETURNING id, full_name, phone, is_active`,
    [req.params.id]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'User not found' });
  }

  return apiResponse(res, { data: result.rows[0], message: 'User activated' });
};

exports.listTransactions = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const { status, from_date, to_date } = req.query;

  const conditions = ['1=1'];
  const params = [];
  let i = 1;

  if (status) {
    conditions.push(`p.status = $${i++}`);
    params.push(status);
  }
  if (from_date) {
    conditions.push(`p.created_at >= $${i++}`);
    params.push(from_date);
  }
  if (to_date) {
    conditions.push(`p.created_at <= $${i++}`);
    params.push(to_date);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM payments p ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT p.*, o.order_number, u.full_name AS user_name, u.phone AS user_phone
     FROM payments p
     LEFT JOIN orders o ON o.id = p.order_id
     LEFT JOIN users u ON u.id = p.user_id
     ${where}
     ORDER BY p.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  return apiResponse(res, {
    data: { transactions: result.rows },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.listProductsModeration = async (req, res) => {
  const result = await db.query(
    `SELECT p.id, p.title, p.price, p.status, p.created_at, u.full_name AS seller_name
     FROM products p JOIN users u ON u.id = p.seller_id
     ORDER BY p.created_at DESC LIMIT 50`
  );
  return apiResponse(res, { data: result.rows });
};

exports.updateProductStatus = async (req, res) => {
  const { status } = req.body;
  const allowed = ['active', 'hidden', 'pending_review'];
  if (!allowed.includes(status)) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid status' });
  }

  const result = await db.query(
    `UPDATE products SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, title, status`,
    [status, req.params.id]
  );

  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Product not found' });
  }

  return apiResponse(res, { data: result.rows[0], message: 'Product updated' });
};
