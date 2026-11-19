import request from 'supertest';
import app from '../src/app';
import { ALL_PLANS, getPlanConfig } from '../src/config/plans.config';
import { CurrencyConversionService } from '../src/services/billing/currencyConversion.service';
import { KoraPaymentService } from '../src/services/billing/koraPayment.service';

describe('Commercial Billing & Products Engine Tests', () => {
  it('should return all 15 canonical subscription and product plans', async () => {
    const res = await request(app).get('/api/v1/billing/plans');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.plans).toBeInstanceOf(Array);
    expect(res.body.plans.length).toBeGreaterThanOrEqual(15);

    // Verify key products exist
    const planCodes = res.body.plans.map((p: any) => p.code);
    expect(planCodes).toContain('starter');
    expect(planCodes).toContain('pro');
    expect(planCodes).toContain('institutional');
    expect(planCodes).toContain('copytrading');
    expect(planCodes).toContain('grid_monthly');
    expect(planCodes).toContain('grid_lifetime');
    expect(planCodes).toContain('indicator_quantum_edge');
    expect(planCodes).toContain('classes_online');
    expect(planCodes).toContain('classes_physical');
    expect(planCodes).toContain('elite_starter');
    expect(planCodes).toContain('elite_elite');
  });

  it('should resolve aliases for indicators properly', () => {
    const alias1 = getPlanConfig('indicator_vip');
    const alias2 = getPlanConfig('indicator_gold');
    const direct = getPlanConfig('indicator_quantum_edge');

    expect(alias1).toBeDefined();
    expect(alias2).toBeDefined();
    expect(direct).toBeDefined();
    expect(alias1?.code).toBe('indicator_quantum_edge');
    expect(alias2?.code).toBe('indicator_quantum_edge');
    expect(direct?.code).toBe('indicator_quantum_edge');
  });

  it('should calculate live USD to KES exchange rate with fallback', async () => {
    const kes = await CurrencyConversionService.convertUsdToKes(100);
    expect(typeof kes).toBe('number');
    expect(kes).toBeGreaterThan(10000); // 100 USD > 10,000 KES
    expect(kes).toBeLessThan(20000);
  });

  it('should verify HMAC-SHA256 signatures for Kora webhooks accurately', () => {
    const crypto = require('crypto');
    const payload = JSON.stringify({ event: 'charge.success', data: { reference: 'TEST-123' } });
    const secret = 'test_secret_key_123';

    const validSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    const isValid = KoraPaymentService.verifyWebhookSignature(payload, validSignature, secret);
    const isInvalid = KoraPaymentService.verifyWebhookSignature(payload, 'wrong_signature', secret);

    expect(isValid).toBe(true);
    expect(isInvalid).toBe(false);
  });

  it('should require authentication for subscription management endpoints', async () => {
    const subRes = await request(app).get('/api/v1/billing/subscription');
    expect(subRes.status).toBe(401);

    const histRes = await request(app).get('/api/v1/billing/history');
    expect(histRes.status).toBe(401);

    const checkRes = await request(app).post('/api/v1/billing/checkout').send({ planKey: 'pro' });
    expect(checkRes.status).toBe(401);
  });

  it('should require admin authorization for billing metrics', async () => {
    const adminRes = await request(app).get('/api/v1/billing/admin/metrics');
    expect(adminRes.status).toBe(401);
  });
});
