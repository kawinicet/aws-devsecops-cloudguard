const request = require('supertest');
const app = require('../src/app');

describe('AWS CloudGuard DevSecOps API & Security Tests', () => {
  test('GET /api/health should return 200 and HEALTHY status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('HEALTHY');
    expect(res.body.service).toBe('aws-devsecops-cloudguard');
  });

  test('Security Headers (Helmet) should be present on responses', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  test('GET /api/pipeline-status should return all 6 security gates', async () => {
    const res = await request(app).get('/api/pipeline-status');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.securityGates).toHaveLength(6);
  });

  test('POST /api/simulate-scan should block secret-leak scenario', async () => {
    const res = await request(app)
      .post('/api/simulate-scan')
      .send({ scenario: 'secret-leak' });
    expect(res.statusCode).toBe(200);
    expect(res.body.result.blocked).toBe(true);
    expect(res.body.result.severity).toBe('CRITICAL');
  });

  test('POST /api/simulate-scan should pass clean-code scenario', async () => {
    const res = await request(app)
      .post('/api/simulate-scan')
      .send({ scenario: 'clean-code' });
    expect(res.statusCode).toBe(200);
    expect(res.body.result.blocked).toBe(false);
  });
});
