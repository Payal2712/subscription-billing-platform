const request = require('supertest');
const app = require('../src/app');

describe('Subscription & Payment APIs', () => {
  it('GET /plans - Should retrieve standard subscription plans', async () => {
    const res = await request(app).get('/plans');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.plans)).toBe(true);
  });

  it('GET /subscription - Should reject unauthorized requests without token', async () => {
    const res = await request(app).get('/subscription');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
