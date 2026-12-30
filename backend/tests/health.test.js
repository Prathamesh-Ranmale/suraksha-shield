const request = require('supertest');
const { createApp } = require('../src/app');

describe('Phase 2 Health & Error Handling API', () => {
  const app = createApp();

  test('GET /api/v1/health returns consistent success envelope', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBeDefined();
    expect(res.body.data.timestamp).toBeDefined();
  });

  test('Unknown route returns standardized 404 envelope', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
