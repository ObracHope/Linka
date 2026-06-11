const express = require('express');
const db = require('../config/database');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.post('/mpesa', paymentController.handleMpesaWebhook);

router.post('/airtel', async (req, res) => {
  const { transaction_id, status, amount, reference } = req.body;
  if (status === 'SUCCESS') {
    await db.query(
      `UPDATE payments SET status = 'success', transaction_id = $1, updated_at = NOW()
       WHERE order_id::text = $2 OR id::text = $2`,
      [transaction_id, reference]
    );
  }
  res.json({ success: true });
});

router.post('/tigo', async (req, res) => {
  const { result, transaction_id, external_reference } = req.body;
  if (result === 'completed') {
    await db.query(
      `UPDATE payments SET status = 'success', transaction_id = $1, updated_at = NOW()
       WHERE order_id::text = $2 OR id::text = $2`,
      [transaction_id, external_reference]
    );
  }
  res.json({ success: true });
});

router.post('/halopesa', async (req, res) => {
  const { control_number, status } = req.body;
  if (status === 'paid') {
    await db.query(
      `UPDATE payment_requests SET status = 'paid', confirmed_at = NOW() WHERE control_number = $1`,
      [control_number]
    );
  }
  res.json({ success: true });
});

router.post('/bank', async (req, res) => {
  const { control_number, status, reference } = req.body;
  if (status === 'success') {
    const pr = await db.query('SELECT * FROM payment_requests WHERE control_number = $1', [control_number]);
    if (pr.rows.length) {
      await db.query(
        `UPDATE payment_requests SET status = 'paid', bank_reference = $1, confirmed_at = NOW() WHERE control_number = $2`,
        [reference, control_number]
      );
      if (pr.rows[0].order_id) {
        await db.query(
          `UPDATE orders SET payment_status = 'paid', status = 'processing', updated_at = NOW() WHERE id = $1`,
          [pr.rows[0].order_id]
        );
      }
    }
  }
  res.json({ success: true });
});

module.exports = router;
