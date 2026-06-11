const logger = require('../utils/logger');

const MPESA_BASE = process.env.MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

async function getMpesaToken() {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  if (!key || !secret) return null;

  const auth = Buffer.from(`${key}:${secret}`).toString('base64');
  const res = await fetch(`${MPESA_BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await res.json();
  return data.access_token;
}

function mpesaPassword() {
  const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  const password = Buffer.from(
    `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
  ).toString('base64');
  return { timestamp, password };
}

async function initiateMpesaStkPush({ phone, amount, orderReference, callbackUrl }) {
  const token = await getMpesaToken();
  if (!token) {
    return {
      simulated: true,
      checkout_request_id: `ws_CO_DEV_${Date.now()}`,
      merchant_request_id: `mr_DEV_${Date.now()}`,
      message: 'STK push simulated (M-Pesa credentials not configured)',
    };
  }

  const { timestamp, password } = mpesaPassword();
  const formattedPhone = phone.startsWith('255') ? phone : `255${phone.replace(/^0/, '')}`;

  const res = await fetch(`${MPESA_BASE}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(amount),
      PartyA: formattedPhone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: formattedPhone,
      CallBackURL: callbackUrl || process.env.MPESA_CALLBACK_URL,
      AccountReference: orderReference,
      TransactionDesc: `Payment for ${orderReference}`,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    logger.error('M-Pesa STK push failed', data);
    throw new Error(data.errorMessage || 'M-Pesa STK push failed');
  }

  return {
    checkout_request_id: data.CheckoutRequestID,
    merchant_request_id: data.MerchantRequestID,
    message: data.ResponseDescription,
  };
}

module.exports = { initiateMpesaStkPush, getMpesaToken };
