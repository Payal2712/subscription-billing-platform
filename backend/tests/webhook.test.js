const request = require('supertest');
const app = require('../src/app');

describe('Stripe Webhook Endpoint & Idempotency', () => {
  it('POST /webhook - Should process checkout.session.completed event and enforce idempotency', async () => {
    const mockStripeEventId = `evt_test_${Date.now()}`;
    const payload = {
      id: mockStripeEventId,
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_session_123',
          metadata: {
            userId: 'non-existent-user-id',
            planId: 'non-existent-plan-id'
          }
        }
      }
    };

    // First Call
    const res1 = await request(app)
      .post('/webhook')
      .send(payload);

    expect(res1.statusCode).toBe(200);
    expect(res1.body.received).toBe(true);

    // Second Call (Idempotency Check)
    const res2 = await request(app)
      .post('/webhook')
      .send(payload);

    expect(res2.statusCode).toBe(200);
    expect(res2.body.duplicate).toBe(true);
  });
});
