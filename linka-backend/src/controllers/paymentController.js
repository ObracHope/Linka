const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');
const { initiateMpesaStkPush } = require('../services/paymentService');

exports.initiatePayment = async (req, res) => {
  const { provider = 'mpesa', phone } = req.body;
  const orderId = req.params.id;

  const orderResult = await db.query(
    'SELECT * FROM orders WHERE id = $1 AND buyer_id = $2',
    [orderId, req.userId]
  );

  if (!orderResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
  }

  const order = orderResult.rows[0];
  if (order.payment_status === 'paid') {
    return apiResponse(res, { status: 400, success: false, message: 'Order already paid' });
  }

  const paymentId = uuidv4();
  let checkout_request_id = `ws_CO_${Date.now()}`;
  let merchant_request_id = null;
  let message = 'STK push sent to your phone';

  if (provider === 'mpesa' && phone) {
    const stk = await initiateMpesaStkPush({
      phone,
      amount: order.total_amount,
      orderReference: order.order_number,
    });
    checkout_request_id = stk.checkout_request_id;
    merchant_request_id = stk.merchant_request_id;
    message = stk.message || message;
  }

  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, checkout_request_id, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
    [paymentId, orderId, req.userId, order.total_amount, provider, checkout_request_id]
  );

  return apiResponse(res, {
    data: {
      payment_id: paymentId,
      checkout_request_id,
      merchant_request_id,
      status: 'pending',
      message,
    },
  });
};

exports.getPaymentStatus = async (req, res) => {
  const result = await db.query('SELECT * FROM payments WHERE id = $1', [req.params.id]);
  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Payment not found' });
  }
  const payment = result.rows[0];
  return apiResponse(res, {
    data: {
      status: payment.status,
      transaction_id: payment.transaction_id,
      amount: payment.amount,
    },
  });
};

exports.handleMpesaWebhook = async (req, res) => {
  const callback = req.body?.Body?.stkCallback;
  if (!callback) {
    return res.json({ ResultCode: 1, ResultDesc: 'Invalid callback' });
  }

  const checkoutRequestId = callback.CheckoutRequestID;
  const success = callback.ResultCode === 0;

  let transactionId = null;
  if (success && callback.CallbackMetadata?.Item) {
    const receipt = callback.CallbackMetadata.Item.find((i) => i.Name === 'MpesaReceiptNumber');
    transactionId = receipt?.Value;
  }

  await db.query(
    `UPDATE payments SET status = $1, transaction_id = $2, result_code = $3, result_desc = $4,
     callback_response = $5, updated_at = NOW()
     WHERE checkout_request_id = $6`,
    [success ? 'success' : 'failed', transactionId, callback.ResultCode, callback.ResultDesc, JSON.stringify(req.body), checkoutRequestId]
  );

  if (success) {
    await db.query(
      `UPDATE orders SET payment_status = 'paid', status = 'processing', updated_at = NOW()
       WHERE id = (SELECT order_id FROM payments WHERE checkout_request_id = $1)`,
      [checkoutRequestId]
    );
  }

  return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
};
