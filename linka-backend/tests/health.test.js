const request = require('supertest');
const app = require('../src/app');

describe('Health', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Payment methods', () => {
  it('GET /api/v1/payments/methods returns providers', async () => {
    const res = await request(app).get('/api/v1/payments/methods');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mobile_money).toBeDefined();
    expect(res.body.data.banks).toBeDefined();
  });
});

describe('Products', () => {
  it('GET /api/v1/products returns list', async () => {
    const res = await request(app).get('/api/v1/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.products)).toBe(true);
  });
});

describe('Hostels', () => {
  it('GET /api/v1/hostels returns list', async () => {
    const res = await request(app).get('/api/v1/hostels');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.hostels)).toBe(true);
  });
});

describe('Jobs', () => {
  it('GET /api/v1/jobs returns list', async () => {
    const res = await request(app).get('/api/v1/jobs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
