const API_BASE = '/api';
const TOKEN_KEY = 'tradelink-token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage availability errors
  }
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const message =
      typeof data === 'object' && data?.error
        ? data.error
        : `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth & Session
  async login(credentials) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },

  async register(userData) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },

  async demoLogin(role) {
    const data = await apiRequest('/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },

  async logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  getMe: () => apiRequest('/auth/me'),

  // Public Settings & Stats
  getPublicSettings: () => apiRequest('/settings/public'),
  getStats: () => apiRequest('/stats'),

  // Materials
  getMaterials: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/materials${query ? `?${query}` : ''}`);
  },
  getMyMaterials: () => apiRequest('/materials?mine=true'),
  getMaterialById: (id) => apiRequest(`/materials/${encodeURIComponent(id)}`),
  createMaterial: (data) =>
    apiRequest('/materials', { method: 'POST', body: JSON.stringify(data) }),
  updateMaterial: (id, data) =>
    apiRequest(`/materials/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteMaterial: (id) =>
    apiRequest(`/materials/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // RFQs
  getRfqs: () => apiRequest('/rfqs'),
  getRfqById: (id) => apiRequest(`/rfqs/${encodeURIComponent(id)}`),
  createRfq: (data) =>
    apiRequest('/rfqs', { method: 'POST', body: JSON.stringify(data) }),
  updateRfqStatus: (id, status) =>
    apiRequest(`/rfqs/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Quotations
  getQuotations: (rfqId) =>
    apiRequest(rfqId ? `/quotations?rfqId=${encodeURIComponent(rfqId)}` : '/quotations'),
  submitQuotation: (data) =>
    apiRequest('/quotations', { method: 'POST', body: JSON.stringify(data) }),
  awardQuotation: (quotationId) =>
    apiRequest(`/quotations/${encodeURIComponent(quotationId)}/award`, {
      method: 'PUT',
    }),
  shortlistQuotation: (quotationId) =>
    apiRequest(`/quotations/${encodeURIComponent(quotationId)}/shortlist`, {
      method: 'PUT',
    }),

  // Orders
  getOrders: () => apiRequest('/orders'),
  getOrderById: (id) => apiRequest(`/orders/${encodeURIComponent(id)}`),
  createOrder: (data) =>
    apiRequest('/orders', { method: 'POST', body: JSON.stringify(data) }),
  advanceOrderStatus: (id, payload = {}) =>
    apiRequest(`/orders/${encodeURIComponent(id)}/advance`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  disputeOrder: (id, reason) =>
    apiRequest(`/orders/${encodeURIComponent(id)}/dispute`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Messages
  getThreads: () => apiRequest('/messages/threads'),
  getMessages: (threadId) =>
    apiRequest(`/messages?threadId=${encodeURIComponent(threadId)}`),
  sendMessage: (data) =>
    apiRequest('/messages', { method: 'POST', body: JSON.stringify(data) }),

  // Seller Feedbacks
  getFeedbacks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/feedbacks${query ? `?${query}` : ''}`);
  },
  getSellerFeedbackSummaries: () => apiRequest('/feedbacks/sellers'),
  submitFeedback: (data) =>
    apiRequest('/feedbacks', { method: 'POST', body: JSON.stringify(data) }),

  // Admin convenience
  resetDatabase: () => apiRequest('/reset', { method: 'POST' }),
  getDatabaseInfo: () => apiRequest('/database/info'),
};
