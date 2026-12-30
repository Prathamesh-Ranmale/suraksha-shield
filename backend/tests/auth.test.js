const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const env = require('../src/config/env');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} = require('../src/utils/tokens');
const { sanitizeValue } = require('../src/middleware/sanitize');
const { authorize } = require('../src/middleware/auth');
const { registerSchema, updateProfileSchema } = require('../src/validators/authValidators');

describe('Phase 3 Security Utilities & Middleware', () => {
  const sampleUser = {
    _id: '507f1f77bcf86cd799439011',
    email: 'customer@example.com',
    role: 'customer',
  };

  test('signs and verifies access & refresh tokens and prevents cross-use', () => {
    const access = signAccessToken(sampleUser);
    const { token: refresh, expiresAt } = signRefreshToken(sampleUser);

    expect(expiresAt).toBeInstanceOf(Date);
    expect(verifyAccessToken(access).sub).toBe(sampleUser._id);
    expect(verifyRefreshToken(refresh).sub).toBe(sampleUser._id);

    // Access token rejected as refresh & vice versa
    expect(() => verifyRefreshToken(access)).toThrow();
    expect(() => verifyAccessToken(refresh)).toThrow();
  });

  test('rejects expired access tokens with TOKEN_EXPIRED', () => {
    const expired = jwt.sign(
      { sub: sampleUser._id, role: 'customer', type: 'access' },
      env.jwtAccessSecret,
      { expiresIn: -10 }
    );
    expect(() => verifyAccessToken(expired)).toThrow(/expired/i);
  });

  test('hashToken produces deterministic SHA-256 hex digest', () => {
    const h1 = hashToken('token-abc');
    const h2 = hashToken('token-abc');
    const h3 = hashToken('token-xyz');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);
  });

  test('mongoSanitize strips $, dotted keys, and prototype-pollution keys', () => {
    const malicious = {
      email: 'user@example.com',
      password: { $ne: '' },
      'nested.field': 'x',
      arr: [{ $gt: 0, safe: 'ok' }],
    };
    const cleaned = sanitizeValue(malicious);
    expect(cleaned.email).toBe('user@example.com');
    expect(cleaned.password).toEqual({});
    expect(cleaned['nested.field']).toBeUndefined();
    expect(cleaned.arr[0]).toEqual({ safe: 'ok' });
  });

  test('authorize middleware enforces role-based access control', () => {
    const guard = authorize('admin');

    const unauthNext = jest.fn();
    guard({}, {}, unauthNext);
    expect(unauthNext.mock.calls[0][0].statusCode).toBe(401);

    const customerNext = jest.fn();
    guard({ user: { role: 'customer' } }, {}, customerNext);
    expect(customerNext.mock.calls[0][0].statusCode).toBe(403);

    const adminNext = jest.fn();
    guard({ user: { role: 'admin' } }, {}, adminNext);
    expect(adminNext).toHaveBeenCalledWith();
  });

  test('Zod schemas enforce password policy, privacy consent, and block role mass-assignment', () => {
    const weak = registerSchema.safeParse({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: 'short',
      privacyAccepted: true,
    });
    expect(weak.success).toBe(false);

    const noConsent = registerSchema.safeParse({
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: 'Password123',
      privacyAccepted: false,
    });
    expect(noConsent.success).toBe(false);

    const escalation = updateProfileSchema.safeParse({
      firstName: 'Test',
      role: 'admin',
    });
    expect(escalation.success).toBe(false);
  });
});

describe('Phase 3 Auth & Users API Validation and Protection', () => {
  const app = createApp();

  test('POST /api/v1/auth/register rejects missing privacy consent & weak passwords', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Aarav',
      lastName: 'Patel',
      email: 'aarav@example.com',
      password: '123',
      privacyAccepted: false,
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('POST /api/v1/auth/login rejects malformed email', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'not-an-email',
      password: 'Password123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('Protected endpoints return 401 without Bearer token', async () => {
    const endpoints = [
      ['get', '/api/v1/auth/me'],
      ['get', '/api/v1/auth/sessions'],
      ['post', '/api/v1/auth/logout-all'],
      ['get', '/api/v1/users/profile'],
      ['put', '/api/v1/users/profile'],
      ['patch', '/api/v1/users/password'],
      ['get', '/api/v1/users/history'],
    ];

    for (const [method, url] of endpoints) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTH_REQUIRED');
    }
  });

  test('POST /api/v1/auth/refresh returns 401 when no token is provided', async () => {
    const res = await request(app).post('/api/v1/auth/refresh').send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('REFRESH_TOKEN_MISSING');
  });

  test('GET /api/v1/docs.json serves valid OpenAPI 3.0 spec', async () => {
    const res = await request(app).get('/api/v1/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/auth/login']).toBeDefined();
    expect(res.body.paths['/users/profile']).toBeDefined();
  });
});
