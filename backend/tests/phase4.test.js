const request = require('supertest');
const { createApp } = require('../src/app');
const { signAccessToken } = require('../src/utils/tokens');
const { parseCsvLines } = require('../src/services/policyService');
const { createPolicySchema } = require('../src/validators/policyValidators');
const { User } = require('../src/models');

describe('Phase 4 Policy, Provider & Admin Validation / RBAC', () => {
  const app = createApp();

  test('parseCsvLines handles quoted commas and escaped quotes', () => {
    const csv = [
      'name,type,provider,premium,coverage,riskLevel,description',
      '"Star Health, Classic",health,"Star Health",5500,500000,low,"Includes ""cashless"" care"',
    ].join('\n');
    const rows = parseCsvLines(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1][0]).toBe('Star Health, Classic');
    expect(rows[1][6]).toBe('Includes "cashless" care');
  });

  test('createPolicySchema rejects invalid age bounds & dates', () => {
    const badAge = createPolicySchema.safeParse({
      name: 'Age Fail',
      type: 'health',
      provider: 'Star Health',
      premium: 5000,
      coverage: 300000,
      riskLevel: 'low',
      minAge: 60,
      maxAge: 25,
    });
    expect(badAge.success).toBe(false);

    const badDate = createPolicySchema.safeParse({
      name: 'Date Fail',
      type: 'life',
      provider: 'LIC',
      premium: 6000,
      coverage: 500000,
      riskLevel: 'medium',
      validityStart: '2028-01-01',
      validityEnd: '2025-01-01',
    });
    expect(badDate.success).toBe(false);
  });

  test('invalid ObjectId params return 400 VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/v1/policies/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');

    const provRes = await request(app).get('/api/v1/providers/bad-id');
    expect(provRes.status).toBe(400);
    expect(provRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('admin & write endpoints reject unauthenticated requests with 401', async () => {
    const protectedEndpoints = [
      ['get', '/api/v1/admin/dashboard'],
      ['get', '/api/v1/admin/users'],
      ['get', '/api/v1/admin/audit-logs'],
      ['post', '/api/v1/policies'],
      ['post', '/api/v1/policies/import-csv'],
      ['post', '/api/v1/providers'],
    ];

    for (const [method, url] of protectedEndpoints) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_REQUIRED');
    }
  });

  test('admin endpoints reject authenticated customer tokens with 403', async () => {
    const fakeCustomer = {
      _id: '507f1f77bcf86cd799439099',
      email: 'cust@example.com',
      role: 'customer',
      isActive: true,
    };
    const spy = jest.spyOn(User, 'findById').mockResolvedValue(fakeCustomer);
    const token = signAccessToken(fakeCustomer);

    try {
      const dashRes = await request(app)
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${token}`);
      expect(dashRes.status).toBe(403);
      expect(dashRes.body.error.code).toBe('FORBIDDEN');

      const createPolicyRes = await request(app)
        .post('/api/v1/policies')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect(createPolicyRes.status).toBe(403);
      expect(createPolicyRes.body.error.code).toBe('FORBIDDEN');
    } finally {
      spy.mockRestore();
    }
  });

  test('OpenAPI spec includes Phase 4 routes', async () => {
    const res = await request(app).get('/api/v1/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.paths['/policies']).toBeDefined();
    expect(res.body.paths['/providers']).toBeDefined();
    expect(res.body.paths['/admin/dashboard']).toBeDefined();
    expect(res.body.paths['/admin/audit-logs']).toBeDefined();
  });
});
