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
    '/providers': {
      get: { tags: ['Providers'], summary: 'List insurance providers with pagination', responses: { 200: { description: 'Providers returned' } } },
      post: { tags: ['Providers'], security: [{ bearerAuth: [] }], summary: 'Admin: create provider', responses: { 201: { description: 'Created' } } },
    },
    '/providers/{id}': {
      get: { tags: ['Providers'], summary: 'Get provider details & active policies', responses: { 200: { description: 'Provider returned' } } },
      put: { tags: ['Providers'], security: [{ bearerAuth: [] }], summary: 'Admin: update provider', responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Providers'], security: [{ bearerAuth: [] }], summary: 'Admin: deactivate provider', responses: { 200: { description: 'Deactivated' } } },
    },
    '/policies': {
      get: { tags: ['Policies'], summary: 'Browse/filter/paginate policies', responses: { 200: { description: 'Policies returned' } } },
      post: { tags: ['Policies'], security: [{ bearerAuth: [] }], summary: 'Admin: create policy', responses: { 201: { description: 'Created' } } },
    },
    '/policies/search': {
      get: { tags: ['Policies'], summary: 'Search policies safely (escaped regex)', responses: { 200: { description: 'Search results' } } },
    },
    '/policies/filters': {
      get: { tags: ['Policies'], summary: 'Get available categories, providers, risk levels & ranges', responses: { 200: { description: 'Filter metadata' } } },
    },
    '/policies/import-csv': {
      post: { tags: ['Policies'], security: [{ bearerAuth: [] }], summary: 'Admin: bulk import policies via CSV', responses: { 201: { description: 'Import summary' } } },
    },
    '/policies/{id}': {
      get: { tags: ['Policies'], summary: 'Get policy with benefits, exclusions & eligibility rules', responses: { 200: { description: 'Policy details' } } },
      put: { tags: ['Policies'], security: [{ bearerAuth: [] }], summary: 'Admin: update policy (bumps version)', responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Policies'], security: [{ bearerAuth: [] }], summary: 'Admin: archive policy safely', responses: { 200: { description: 'Archived' } } },
    },
    '/policies/{id}/status': {
      patch: { tags: ['Policies'], security: [{ bearerAuth: [] }], summary: 'Admin: activate/deactivate/archive policy', responses: { 200: { description: 'Status updated' } } },
    },
    '/admin/dashboard': {
      get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: platform overview metrics', responses: { 200: { description: 'Metrics returned' } } },
    },
    '/admin/users': {
      get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: list & search users', responses: { 200: { description: 'Users returned' } } },
    },
    '/admin/users/{id}/status': {
      patch: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: activate or suspend user account', responses: { 200: { description: 'Updated' } } },
    },
    '/admin/audit-logs': {
      get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: query immutable audit logs', responses: { 200: { description: 'Audit logs returned' } } },
    },
    '/admin/analytics': {
      get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: Recharts analytics aggregations', responses: { 200: { description: 'Analytics returned' } } },
    },
    '/admin/reports': {
      get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: export catalogue/providers/customers/enquiries CSV or PDF', responses: { 200: { description: 'Report download' } } },
    },
    '/admin/notifications/broadcast': {
      post: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin: broadcast in-app announcement', responses: { 201: { description: 'Broadcast sent' } } },
    },
    '/recommendations': {
      post: { tags: ['Recommendations'], security: [{ bearerAuth: [] }], summary: 'Run backtracking recommendation engine (single or portfolio mode)', responses: { 201: { description: 'Recommendations generated' } } },
    },
    '/recommendations/history': {
      get: { tags: ['Recommendations'], security: [{ bearerAuth: [] }], summary: 'List user recommendation history snapshots', responses: { 200: { description: 'History returned' } } },
    },
    '/recommendations/{id}': {
      get: { tags: ['Recommendations'], security: [{ bearerAuth: [] }], summary: 'Get recommendation snapshot & rejection explanations', responses: { 200: { description: 'Recommendation returned' } } },
      delete: { tags: ['Recommendations'], security: [{ bearerAuth: [] }], summary: 'Delete recommendation snapshot', responses: { 200: { description: 'Deleted' } } },
    },
    '/recommendations/{id}/pdf': {
      get: { tags: ['Recommendations'], security: [{ bearerAuth: [] }], summary: 'Download recommendation PDF report', responses: { 200: { description: 'PDF stream' } } },
    },
    '/comparisons': {
      post: { tags: ['Comparisons'], security: [{ bearerAuth: [] }], summary: 'Compare 2–4 active policies and save snapshot', responses: { 201: { description: 'Comparison saved' } } },
    },
    '/comparisons/history': {
      get: { tags: ['Comparisons'], security: [{ bearerAuth: [] }], summary: 'List saved comparison history', responses: { 200: { description: 'History returned' } } },
    },
    '/comparisons/{id}/pdf': {
      get: { tags: ['Comparisons'], security: [{ bearerAuth: [] }], summary: 'Download comparison PDF report', responses: { 200: { description: 'PDF stream' } } },
    },
    '/saved-policies': {
      get: { tags: ['Saved Policies'], security: [{ bearerAuth: [] }], summary: 'List saved favourite policies', responses: { 200: { description: 'Saved list' } } },
      post: { tags: ['Saved Policies'], security: [{ bearerAuth: [] }], summary: 'Save policy to favourites', responses: { 201: { description: 'Saved' } } },
    },
    '/saved-policies/pdf': {
      get: { tags: ['Saved Policies'], security: [{ bearerAuth: [] }], summary: 'Download saved policies PDF report', responses: { 200: { description: 'PDF stream' } } },
    },
    '/documents': {
      get: { tags: ['Documents'], summary: 'List available policy documents', responses: { 200: { description: 'Documents returned' } } },
    },
    '/documents/policies/{id}': {
      post: { tags: ['Documents'], security: [{ bearerAuth: [] }], summary: 'Admin: upload policy PDF/image document', responses: { 201: { description: 'Uploaded' } } },
    },
    '/notifications': {
      get: { tags: ['Notifications'], security: [{ bearerAuth: [] }], summary: 'List in-app notifications & unread count', responses: { 200: { description: 'Notifications returned' } } },
    },
    '/enquiries': {
      get: { tags: ['Enquiries'], security: [{ bearerAuth: [] }], summary: 'List own enquiries (all for admin)', responses: { 200: { description: 'Enquiries returned' } } },
      post: { tags: ['Enquiries'], security: [{ bearerAuth: [] }], summary: 'Submit policy enquiry with explicit consent', responses: { 201: { description: 'Enquiry submitted' } } },
    },
    '/chatbot/ask': {
      post: { tags: ['Chatbot'], security: [{ bearerAuth: [] }], summary: 'Ask grounded question using verified DB records & glossary', responses: { 200: { description: 'Grounded answer' } } },
    },
  },
};

module.exports = { openApiSpec };
