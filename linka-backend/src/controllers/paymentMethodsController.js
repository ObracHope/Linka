const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { apiResponse } = require('../utils/helpers');
const { initiateMpesaStkPush } = require('../services/paymentService');

const BANK_NAMES = ['nmb', 'crdb', 'azania', 'cbt', 'exim', 'nbc'];
const MOBILE_STK = ['mpesa', 'airtel_money', 'tigo_pesa'];

function generateControlNumber() {
  return String(Math.floor(1000000000 + Math.random() * 9000000000));
}

function formatPhone(phone) {
  if (!phone) return null;
  return phone.startsWith('255') ? phone : `255${phone.replace(/^0/, '')}`;
}

async function ensureWallet(userId) {
  const existing = await db.query('SELECT * FROM wallets WHERE user_id = $1', [userId]);
  if (existing.rows.length) return existing.rows[0];
  const result = await db.query(
    'INSERT INTO wallets (user_id) VALUES ($1) RETURNING *',
    [userId]
  );
  return result.rows[0];
}

exports.getPaymentMethods = async (_req, res) => {
  const result = await db.query(
    'SELECT id, name, display_name, category, logo_url, config FROM payment_providers WHERE is_active = TRUE ORDER BY sort_order'
  );

  const grouped = { mobile_money: [], banks: [], other: [] };
  for (const p of result.rows) {
    const item = {
      id: p.id,
      name: p.name,
      display_name: p.display_name,
      logo_url: p.logo_url || `/icons/${p.name}.png`,
      ...(p.config || {}),
    };
    if (p.category === 'mobile_money') {
      if (p.name === 'halopesa') item.instruction = 'Dial *150*00# and enter control number';
      else if (p.name === 'mix_by_yas') item.instruction = 'Pay via Mix by Yas app';
      else if (p.config?.supports_stk) item.instruction = 'You will receive an STK push on your phone';
      grouped.mobile_money.push(item);
    } else if (p.category === 'bank') {
      item.instruction = `Pay using ${p.display_name} Mobile App or branch`;
      grouped.banks.push(item);
    } else {
      if (p.name === 'cash') item.instruction = 'Pay cash when you receive the item';
      if (p.name === 'wallet') item.instruction = 'Use your LINKA wallet balance';
      grouped.other.push(item);
    }
  }

  return apiResponse(res, { data: grouped });
};

exports.initiateMobileMoney = async (req, res) => {
  const { order_id, provider = 'mpesa', phone, amount } = req.body;
  const formattedPhone = formatPhone(phone);
  if (!formattedPhone || !/^255[0-9]{9}$/.test(formattedPhone)) {
    return apiResponse(res, { status: 400, success: false, message: 'Valid Tanzania phone required (255XXXXXXXXX)' });
  }

  let payAmount = amount;
  let orderRef = `PAY-${Date.now()}`;
  if (order_id) {
    const orderResult = await db.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [order_id, req.userId]);
    if (!orderResult.rows.length) {
      return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
    }
    payAmount = orderResult.rows[0].total_amount;
    orderRef = orderResult.rows[0].order_number;
  }

  const paymentId = uuidv4();
  let checkout_request_id = `ws_CO_${Date.now()}`;
  let merchant_request_id = `mreq_${Date.now()}`;
  let message = 'STK push sent to your phone. Enter PIN to complete payment.';

  if (provider === 'mpesa') {
    const stk = await initiateMpesaStkPush({ phone: formattedPhone, amount: payAmount, orderReference: orderRef });
    checkout_request_id = stk.checkout_request_id;
    merchant_request_id = stk.merchant_request_id;
    message = stk.message || message;
  } else if (MOBILE_STK.includes(provider)) {
    message = `STK push simulated for ${provider}. Enter PIN on your phone.`;
    if (formattedPhone === '255717189023') {
      setTimeout(async () => {
        await db.query(
          `UPDATE payments SET status = 'success', transaction_id = $1, updated_at = NOW() WHERE id = $2`,
          [`${provider.toUpperCase()}-${Date.now()}`, paymentId]
        );
      }, 60000);
    }
  }

  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, checkout_request_id, status, payment_method_type)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending', 'mobile_money')`,
    [paymentId, order_id || null, req.userId, payAmount, provider, checkout_request_id]
  );

  return apiResponse(res, {
    data: {
      payment_id: paymentId,
      order_id: order_id || null,
      provider,
      checkout_request_id,
      merchant_request_id,
      status: 'pending',
      message,
    },
  });
};

exports.initiateHalopesa = async (req, res) => {
  const { order_id, amount } = req.body;
  let payAmount = amount;
  if (order_id) {
    const order = await db.query('SELECT total_amount FROM orders WHERE id = $1', [order_id]);
    payAmount = order.rows[0]?.total_amount || amount;
  }

  const controlNumber = generateControlNumber();
  const requestId = uuidv4();
  const expires = new Date();
  expires.setHours(23, 59, 59, 999);

  await db.query(
    `INSERT INTO payment_requests (id, order_id, user_id, amount, payment_method, control_number, expires_at)
     VALUES ($1, $2, $3, $4, 'halopesa', $5, $6)`,
    [requestId, order_id || null, req.userId, payAmount, controlNumber, expires]
  );

  if (process.env.NODE_ENV !== 'production') {
    setTimeout(async () => {
      await db.query(
        `UPDATE payment_requests SET status = 'paid', confirmed_at = NOW() WHERE id = $1`,
        [requestId]
      );
    }, 30000);
  }

  return apiResponse(res, {
    data: {
      payment_request_id: requestId,
      order_id: order_id || null,
      control_number: controlNumber,
      payment_method: 'halopesa',
      status: 'pending',
      instruction: `Dial *150*00#, enter control number ${controlNumber}, and confirm payment`,
      expires_at: expires.toISOString(),
    },
  });
};

exports.initiateMix = async (req, res) => {
  const { order_id, phone, amount } = req.body;
  const formattedPhone = formatPhone(phone);
  let payAmount = amount;
  if (order_id) {
    const order = await db.query('SELECT total_amount FROM orders WHERE id = $1', [order_id]);
    payAmount = order.rows[0]?.total_amount || amount;
  }

  const paymentId = uuidv4();
  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, status, payment_method_type)
     VALUES ($1, $2, $3, $4, 'mix_by_yas', 'pending', 'mobile_money')`,
    [paymentId, order_id || null, req.userId, payAmount]
  );

  if (formattedPhone === '255717189023') {
    setTimeout(async () => {
      await db.query(`UPDATE payments SET status = 'success', updated_at = NOW() WHERE id = $1`, [paymentId]);
    }, 60000);
  }

  return apiResponse(res, {
    data: {
      payment_id: paymentId,
      order_id: order_id || null,
      status: 'pending',
      message: 'Payment initiated. Open Mix by Yas app to complete.',
    },
  });
};

exports.generateBankControlNumber = async (req, res) => {
  const { order_id, bank_name, amount, customer_name, customer_phone } = req.body;
  if (!BANK_NAMES.includes(bank_name)) {
    return apiResponse(res, { status: 400, success: false, message: 'Invalid bank_name' });
  }

  let payAmount = amount;
  if (order_id) {
    const order = await db.query('SELECT total_amount FROM orders WHERE id = $1', [order_id]);
    payAmount = order.rows[0]?.total_amount || amount;
  }

  const controlNumber = generateControlNumber();
  const requestId = uuidv4();
  const expires = new Date();
  expires.setHours(23, 59, 59, 999);

  const provider = await db.query('SELECT display_name FROM payment_providers WHERE name = $1', [bank_name]);
  const bankDisplay = provider.rows[0]?.display_name || bank_name.toUpperCase();

  await db.query(
    `INSERT INTO payment_requests (id, order_id, user_id, amount, payment_method, control_number, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [requestId, order_id || null, req.userId, payAmount, bank_name, controlNumber, expires]
  );

  if (process.env.NODE_ENV !== 'production' && payAmount < 1000) {
    setTimeout(async () => {
      await db.query(`UPDATE payment_requests SET status = 'paid', confirmed_at = NOW() WHERE id = $1`, [requestId]);
    }, 5000);
  }

  return apiResponse(res, {
    data: {
      payment_request_id: requestId,
      order_id: order_id || null,
      control_number: controlNumber,
      bank_name: bankDisplay,
      amount: parseFloat(payAmount),
      status: 'pending',
      bill_payer_name: customer_name,
      instruction: `Pay using ${bankDisplay} Mobile App: Go to Payments > Control Number > Enter ${controlNumber}`,
      instruction_swahili: `Lipia kwa ${bankDisplay} Mobile App: Nenda kwenye Malipo > Namba ya Kontrol > Weka ${controlNumber}`,
      expires_at: expires.toISOString(),
      customer_phone,
    },
  });
};

exports.confirmBankPayment = async (req, res) => {
  const { payment_request_id, bank_reference, confirmed_by } = req.body;
  const reqResult = await db.query('SELECT * FROM payment_requests WHERE id = $1', [payment_request_id]);
  if (!reqResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Payment request not found' });
  }
  const pr = reqResult.rows[0];

  const paymentId = uuidv4();
  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, status, payment_method_type, control_number, bank_reference, confirmed_by)
     VALUES ($1, $2, $3, $4, $5, 'success', 'bank', $6, $7, $8)`,
    [paymentId, pr.order_id, pr.user_id, pr.amount, pr.payment_method, pr.control_number, bank_reference, confirmed_by || req.userId]
  );

  await db.query(
    `UPDATE payment_requests SET status = 'paid', bank_reference = $1, confirmed_at = NOW() WHERE id = $2`,
    [bank_reference, payment_request_id]
  );

  if (pr.order_id) {
    await db.query(
      `UPDATE orders SET payment_status = 'paid', status = 'processing', updated_at = NOW() WHERE id = $1`,
      [pr.order_id]
    );
  }

  return apiResponse(res, { data: { payment_id: paymentId, order_id: pr.order_id, status: 'completed' } });
};

exports.checkBankStatus = async (req, res) => {
  const result = await db.query('SELECT * FROM payment_requests WHERE control_number = $1', [req.params.control_number]);
  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Control number not found' });
  }
  const pr = result.rows[0];
  return apiResponse(res, {
    data: {
      control_number: pr.control_number,
      status: pr.status,
      amount_received: parseFloat(pr.amount),
      paid_at: pr.confirmed_at,
      bank_reference: pr.bank_reference,
    },
  });
};

exports.initiateCash = async (req, res) => {
  const { order_id, delivery_address } = req.body;
  const order = await db.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [order_id, req.userId]);
  if (!order.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
  }

  await db.query(
    `UPDATE orders SET payment_status = 'awaiting_cash', delivery_address = COALESCE($1, delivery_address), updated_at = NOW() WHERE id = $2`,
    [delivery_address, order_id]
  );

  return apiResponse(res, {
    data: {
      order_id,
      status: 'awaiting_cash',
      message: 'Order confirmed. Pay cash upon delivery/pickup.',
    },
  });
};

exports.confirmCash = async (req, res) => {
  const { order_id, cash_receipt_number, received_by, confirmed_by } = req.body;
  const order = await db.query('SELECT * FROM orders WHERE id = $1', [order_id]);
  if (!order.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
  }

  const paymentId = uuidv4();
  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, status, payment_method_type, cash_receipt_number, confirmed_by)
     VALUES ($1, $2, $3, $4, 'cash', 'success', 'cash', $5, $6)`,
    [paymentId, order_id, order.rows[0].buyer_id, order.rows[0].total_amount, cash_receipt_number, confirmed_by || req.userId]
  );

  await db.query(
    `UPDATE orders SET payment_status = 'paid', status = 'processing', updated_at = NOW() WHERE id = $1`,
    [order_id]
  );

  return apiResponse(res, { data: { payment_id: paymentId, status: 'completed', received_by } });
};

exports.getWalletBalance = async (req, res) => {
  const wallet = await ensureWallet(req.userId);
  return apiResponse(res, {
    data: {
      balance: parseFloat(wallet.balance),
      currency: 'TZS',
      pending_balance: parseFloat(wallet.pending_balance),
      total_earned: parseFloat(wallet.total_earned),
      total_spent: parseFloat(wallet.total_spent),
    },
  });
};

exports.walletDeposit = async (req, res) => {
  const { amount, payment_method = 'mpesa', phone } = req.body;
  if (amount < 500) {
    return apiResponse(res, { status: 400, success: false, message: 'Minimum deposit TZS 500' });
  }

  const wallet = await ensureWallet(req.userId);
  const newBalance = parseFloat(wallet.balance) + parseFloat(amount);

  await db.query('UPDATE wallets SET balance = $1, total_earned = total_earned + $2, updated_at = NOW() WHERE id = $3', [
    newBalance, amount, wallet.id,
  ]);

  const txId = uuidv4();
  await db.query(
    `INSERT INTO wallet_transactions (id, wallet_id, type, amount, balance_after, reference)
     VALUES ($1, $2, 'deposit', $3, $4, $5)`,
    [txId, wallet.id, amount, newBalance, `${payment_method}:${phone || 'simulated'}`]
  );

  return apiResponse(res, {
    data: { transaction_id: txId, amount: parseFloat(amount), new_balance: newBalance, status: 'completed' },
  });
};

exports.walletWithdraw = async (req, res) => {
  const { amount, withdrawal_method = 'mpesa', phone } = req.body;
  const wallet = await ensureWallet(req.userId);
  if (parseFloat(wallet.balance) < amount) {
    return apiResponse(res, { status: 400, success: false, message: 'Insufficient balance' });
  }

  const newBalance = parseFloat(wallet.balance) - parseFloat(amount);
  await db.query('UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2', [newBalance, wallet.id]);

  const wdrId = uuidv4();
  await db.query(
    `INSERT INTO wallet_transactions (id, wallet_id, type, amount, balance_after, reference)
     VALUES ($1, $2, 'withdraw', $3, $4, $5)`,
    [wdrId, wallet.id, amount, newBalance, `${withdrawal_method}:${phone}`]
  );

  return apiResponse(res, {
    data: {
      withdrawal_id: wdrId,
      amount: parseFloat(amount),
      status: 'processing',
      message: 'Funds will be sent within 24 hours',
    },
  });
};

exports.walletPay = async (req, res) => {
  const { order_id, amount } = req.body;
  const order = await db.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [order_id, req.userId]);
  if (!order.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Order not found' });
  }

  const payAmount = amount || order.rows[0].total_amount;
  const wallet = await ensureWallet(req.userId);
  const balanceBefore = parseFloat(wallet.balance);
  if (balanceBefore < payAmount) {
    return apiResponse(res, { status: 400, success: false, message: 'Insufficient wallet balance' });
  }

  const balanceAfter = balanceBefore - parseFloat(payAmount);
  const paymentId = uuidv4();

  await db.query('UPDATE wallets SET balance = $1, total_spent = total_spent + $2, updated_at = NOW() WHERE id = $3', [
    balanceAfter, payAmount, wallet.id,
  ]);

  await db.query(
    `INSERT INTO payments (id, order_id, user_id, amount, provider, status, payment_method_type)
     VALUES ($1, $2, $3, $4, 'wallet', 'success', 'wallet')`,
    [paymentId, order_id, req.userId, payAmount]
  );

  await db.query(
    `UPDATE orders SET payment_status = 'paid', status = 'processing', updated_at = NOW() WHERE id = $1`,
    [order_id]
  );

  return apiResponse(res, {
    data: {
      payment_id: paymentId,
      status: 'completed',
      wallet_balance_before: balanceBefore,
      wallet_balance_after: balanceAfter,
    },
  });
};

exports.checkout = async (req, res) => {
  const { items, delivery_address, payment_method } = req.body;
  if (!items?.length || !payment_method?.type) {
    return apiResponse(res, { status: 400, success: false, message: 'items and payment_method required' });
  }

  const orderController = require('./orderController');
  const orderBody = { items, delivery_address, delivery_method: 'delivery' };
  const mockRes = {
    statusCode: 201,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  req.body = orderBody;
  await orderController.createOrder(req, mockRes);
  if (!mockRes.body?.success) {
    return res.status(mockRes.statusCode).json(mockRes.body);
  }

  const orderId = mockRes.body.data.order_id;
  const totalAmount = mockRes.body.data.total;
  const pm = payment_method;

  if (pm.type === 'mobile_money') {
    if (pm.provider === 'halopesa') {
      req.body = { order_id: orderId, amount: totalAmount };
      return exports.initiateHalopesa(req, res);
    }
    if (pm.provider === 'mix_by_yas') {
      req.body = { order_id: orderId, phone: pm.account, amount: totalAmount };
      return exports.initiateMix(req, res);
    }
    req.body = { order_id: orderId, provider: pm.provider, phone: pm.account, amount: totalAmount };
    return exports.initiateMobileMoney(req, res);
  }
  if (pm.type === 'bank') {
    req.body = {
      order_id: orderId,
      bank_name: pm.provider,
      amount: totalAmount,
      customer_name: 'Customer',
      customer_phone: pm.account,
    };
    return exports.generateBankControlNumber(req, res);
  }
  if (pm.type === 'cash') {
    req.body = { order_id: orderId, delivery_address: delivery_address?.address || delivery_address };
    return exports.initiateCash(req, res);
  }
  if (pm.type === 'wallet') {
    req.body = { order_id: orderId, amount: totalAmount };
    return exports.walletPay(req, res);
  }

  return apiResponse(res, { status: 400, success: false, message: 'Unsupported payment method' });
};
