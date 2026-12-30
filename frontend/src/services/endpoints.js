import api from './api';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  adminLogin: (payload) => api.post('/auth/admin/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const userApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (payload) => api.put('/users/profile', payload),
  changePassword: (payload) => api.patch('/users/password', payload),
  getHistory: () => api.get('/users/history'),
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

export const recommendationApi = {
  create: (payload) => api.post('/recommendations', payload),
  history: (params) => api.get('/recommendations/history', { params }),
  getById: (id) => api.get(`/recommendations/${id}`),
  remove: (id) => api.delete(`/recommendations/${id}`),
  downloadPdf: (id) => api.get(`/recommendations/${id}/pdf`, { responseType: 'blob' }),
};

export const comparisonApi = {
  create: (payload) => api.post('/comparisons', payload),
  history: (params) => api.get('/comparisons/history', { params }),
  getById: (id) => api.get(`/comparisons/${id}`),
  downloadPdf: (id) => api.get(`/comparisons/${id}/pdf`, { responseType: 'blob' }),
};

export const savedPolicyApi = {
  list: () => api.get('/saved-policies'),
  save: (payload) => api.post('/saved-policies', payload),
  remove: (id) => api.delete(`/saved-policies/${id}`),
  downloadPdf: () => api.get('/saved-policies/pdf', { responseType: 'blob' }),
};

export const documentApi = {
  list: () => api.get('/documents'),
  downloadUrl: (policyId, docId) =>
    `${api.defaults.baseURL}/documents/policies/${policyId}/${docId}/download`,
  upload: (policyId, formData) =>
    api.post(`/documents/policies/${policyId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const enquiryApi = {
  list: (params) => api.get('/enquiries', { params }),
  create: (payload) => api.post('/enquiries', payload),
  updateStatus: (id, payload) => api.patch(`/enquiries/${id}/status`, payload),
};

export const chatbotApi = {
  ask: (payload) => api.post('/chatbot/ask', payload),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  analytics: () => api.get('/admin/analytics'),
  downloadReport: (type, format = 'csv') =>
    api.get('/admin/reports', { params: { type, format }, responseType: 'blob' }),
  broadcast: (payload) => api.post('/admin/notifications/broadcast', payload),
  users: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
