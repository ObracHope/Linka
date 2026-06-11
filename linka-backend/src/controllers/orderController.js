const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');

const COMMISSION_RATE = 0.05;

exports.createOrder = async (req, res) => {
  const { items, delivery_address, delivery_method = 'pickup' } = req.body;

  if (!items?.length) {
    return apiResponse(res, { status: 400, success: false, message: 'Order must have at least one item' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    let subtotal = 0;
    let sellerId = null;
    const orderItems = [];

    for (const item of items) {
      const productResult = await client.query('SELECT * FROM products WHERE id = $1 AND status = $2', [
        item.product_id,
        'active',
      ]);
      if (!productResult.rows.length) {
        throw Object.assign(new Error(`Product ${item.product_id} not available`), { status: 400 });
      }
      const product = productResult.rows[0];
      sellerId = product.seller_id;
      const lineTotal = product.price * item.quantity;
      subtotal += lineTotal;
      orderItems.push({ product, quantity: item.quantity, lineTotal });
    }

    const delivery_fee = delivery_method === 'delivery_service' ? 5000 : 0;
    const commission_amount = subtotal * COMMISSION_RATE;
    const total_amount = subtotal + delivery_fee;
    const order_number = `ORD-${Date.now()}`;

    const orderResult = await client.query(
      `INSERT INTO orders (id, order_number, buyer_id, seller_id, total_amount, subtotal, delivery_fee, commission_amount, delivery_address, status, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', 'pending') RETURNING *`,
      [uuidv4(), order_number, req.userId, sellerId, total_amount, subtotal, delivery_fee, commission_amount, typeof delivery_address === 'object' ? JSON.stringify(delivery_address) : delivery_address]
    );

    const order = orderResult.rows[0];

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (id, order_id, product_id, product_name, quantity, price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [uuidv4(), order.id, item.product.id, item.product.title, item.quantity, item.product.price, item.lineTotal]
      );
    }

    await client.query('COMMIT');

    return apiResponse(res, {
      status: 201,
      data: {
        order_id: order.id,
        order_number: order.order_number,
        subtotal,
        delivery_fee,
        total: total_amount,
        payment_required: true,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    return apiResponse(res, { status: err.status || 500, success: false, message: err.message });
  } finally {
    client.release();
  }
};

exports.listOrders = async (req, res) => {
  const result = await db.query(
    `SELECT o.* FROM orders o
     WHERE o.buyer_id = $1 OR o.seller_id = $1
     ORDER BY o.created_at DESC`,
    [req.userId]
  );
  return apiResponse(res, { data: result.rows });
};

exports.getOrder = async (req, res) => {
  const orderResult = await db.query(
    `SELECT * FROM orders WHERE id = $1 AND (buyer_id = $2 OR seller_id = $2)`,
    [req.params.id, req.userId]
  );

  if (!orderResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
  }

  const items = await db.query('SELECT * FROM order_items WHERE order_id = $1', [req.params.id]);
  return apiResponse(res, { data: { ...orderResult.rows[0], items: items.rows } });
};
