const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');

exports.getDashboard = async (req, res) => {
  const [products, orders, sales] = await Promise.all([
    db.query(
      `SELECT COUNT(*) AS count FROM products WHERE seller_id = $1 AND status = 'active'`,
      [req.userId]
    ),
    db.query(
      `SELECT COUNT(*) AS count FROM orders WHERE seller_id = $1 AND status NOT IN ('cancelled')`,
      [req.userId]
    ),
    db.query(
      `SELECT COALESCE(SUM(total_amount - commission_amount), 0) AS revenue,
              COUNT(*) FILTER (WHERE status = 'completed') AS completed_orders
       FROM orders WHERE seller_id = $1 AND payment_status = 'paid'`,
      [req.userId]
    ),
  ]);

  const recentOrders = await db.query(
    `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.created_at,
            u.full_name AS buyer_name
     FROM orders o
     JOIN users u ON u.id = o.buyer_id
     WHERE o.seller_id = $1
     ORDER BY o.created_at DESC LIMIT 10`,
    [req.userId]
  );

  const myProducts = await db.query(
    `SELECT id, title, price, views, status, created_at
     FROM products WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [req.userId]
  );

  const user = await db.query('SELECT rating, total_reviews FROM users WHERE id = $1', [req.userId]);

  return apiResponse(res, {
    data: {
      stats: {
        active_listings: parseInt(products.rows[0].count, 10),
        total_orders: parseInt(orders.rows[0].count, 10),
        total_revenue: parseFloat(sales.rows[0].revenue),
        completed_orders: parseInt(sales.rows[0].completed_orders, 10),
        rating: user.rows[0]?.rating || 0,
        total_reviews: user.rows[0]?.total_reviews || 0,
      },
      recent_orders: recentOrders.rows,
      products: myProducts.rows,
    },
  });
};
