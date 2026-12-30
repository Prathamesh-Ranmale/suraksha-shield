const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Suraksha Shield — Insurance Policy Selection Optimizer API',
    version: '2.0.0',
    description:
      'Production-oriented REST API using backtracking as the core recommendation engine. Pricing in demo records is indicative only and does not guarantee policy acceptance or issuance.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Service & database health check',
        responses: { 200: { description: 'Healthy' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        responses: { 201: { description: 'Registered' }, 409: { description: 'Email exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login (customer or admin)',
        responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/admin/login': {
      post: {
        tags: ['Auth'],
        summary: 'Admin-only login portal endpoint',
        responses: { 200: { description: 'Authenticated as admin' }, 403: { description: 'Not an admin' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and issue new access token',
        responses: { 200: { description: 'Tokens rotated' }, 401: { description: 'Invalid/reused token' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout and revoke current refresh token',
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/auth/logout-all': {
      post: {
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        summary: 'Revoke all active refresh sessions',
        responses: { 200: { description: 'All sessions revoked' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request password reset token (neutral response)',
        responses: { 200: { description: 'Reset instructions prepared' } },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password using valid one-time token',
        responses: { 200: { description: 'Password reset' }, 400: { description: 'Invalid token' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        summary: 'Get authenticated user info',
        responses: { 200: { description: 'User returned' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/auth/sessions': {
      get: {
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        summary: 'List active refresh sessions',
        responses: { 200: { description: 'Sessions returned' } },
      },
    },
    '/users/profile': {
      get: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        summary: 'Get customer profile',
        responses: { 200: { description: 'Profile returned' } },
      },
      put: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        summary: 'Update profile, notification preferences & consent flags',
        responses: { 200: { description: 'Profile updated' } },
      },
    },
    '/users/password': {
      patch: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        summary: 'Change current password and revoke other sessions',
        responses: { 200: { description: 'Password changed' } },
      },
    },
    '/users/history': {
      get: {
        tags: ['Users'],
        security: [{ bearerAuth: [] }],
        summary: 'Get recent recommendation, comparison, and saved policy history',
        responses: { 200: { description: 'History returned' } },
      },
    },
  },
};

module.exports = { openApiSpec };
