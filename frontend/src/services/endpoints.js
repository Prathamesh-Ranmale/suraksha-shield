import api from './api';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  adminLogin: (payload) => api.post('/auth/admin/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const providerApi = {
  list: (params) => api.get('/providers', { params }),
  getById: (id) => api.get(`/providers/${id}`),
  create: (payload) => api.post('/providers', payload),
  update: (id, payload) => api.put(`/providers/${id}`, payload),
  deactivate: (id) => api.delete(`/providers/${id}`),
};

export const policyApi = {
  list: (params) => api.get('/policies', { params }),
  filters: () => api.get('/policies/filters'),
  getById: (id) => api.get(`/policies/${id}`),
  create: (payload) => api.post('/policies', payload),
  update: (id, payload) => api.put(`/policies/${id}`, payload),
  updateStatus: (id, status) => api.patch(`/policies/${id}/status`, { status }),
  archive: (id) => api.delete(`/policies/${id}`),
  importCsv: (csv) => api.post('/policies/import-csv', { csv }),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
};
