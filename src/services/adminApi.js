const STORAGE_BASE_KEY = 'tradelink-admin-api-base';
const STORAGE_SESSION_KEY = 'tradelink-admin-session';
const STORAGE_TOKEN_KEY = 'tradelink-admin-token';

export function getAdminApiBase() {
  try {
    const custom = localStorage.getItem(STORAGE_BASE_KEY);
    return (custom && custom.trim()) ? custom.trim().replace(/\/+$/, '') : '/api';
  } catch {
    return '/api';
  }
}

export function setAdminApiBase(url) {
  try {
    const clean = (url || '').trim().replace(/\/+$/, '');
    if (!clean || clean === '/api') {
      localStorage.removeItem(STORAGE_BASE_KEY);
    } else {
      localStorage.setItem(STORAGE_BASE_KEY, clean);
    }
  } catch {
    // Ignore storage quota/availability errors
  }
}

export function getSavedAdminSession() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    const token = localStorage.getItem(STORAGE_TOKEN_KEY);
    if (!raw || !token) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.role === 'admin' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveAdminSession(user) {
  try {
    if (user) {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_SESSION_KEY);
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(path, options = {}) {
  const base = getAdminApiBase();
  const session = getSavedAdminSession();
  const token = (() => {
    try { return localStorage.getItem(STORAGE_TOKEN_KEY); } catch { return null; }
  })();
  const actor = session ? `${session.name} (${session.email})` : 'Anvi (anvi@admin.in)';

  const headers = {
    'x-admin-actor': actor,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${base}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      saveAdminSession(null);
      window.location.reload();
    }
    const msg = typeof payload === 'object' && payload?.error
      ? payload.error
      : `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return payload;
}

export const adminApi = {
  // Authentication
  async login(credentials) {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (data?.token) {
      try {
        localStorage.setItem(STORAGE_TOKEN_KEY, data.token);
      } catch {}
    }
    return data;
  },

  demoLogin: (role) => request('/auth/demo', { method: 'POST', body: JSON.stringify({ role }) }),

  // Health & Overview
  getHealth: () => request('/health'),
  getReady: () => request('/ready'),
  getOverview: () => request('/admin/overview'),
  getStats: () => request('/stats'),

  // Users
  getUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  createUser: (data) => request('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, updates) => request(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),

  // Materials
  getMaterials: () => request('/materials'),
  updateMaterial: (id, data) => request(`/materials/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateMaterialStatus: (id, status) => request(`/admin/materials/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteMaterial: (id) => request(`/materials/${id}`, { method: 'DELETE' }),

  // RFQs & Quotations
  getRfqs: () => request('/rfqs'),
  updateRfqStatus: (id, status) => request(`/rfqs/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteRfq: (id) => request(`/admin/rfqs/${id}`, { method: 'DELETE' }),
  getQuotations: () => request('/quotations'),
  updateQuotationStatus: (id, status) => request(`/admin/quotations/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

  // Orders
  getOrders: () => request('/orders'),
  updateOrder: (id, updates) => request(`/admin/orders/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  advanceOrder: (id) => request(`/orders/${id}/advance`, { method: 'PUT' }),

  // Moderation & Messages
  getModeration: () => request('/moderation'),
  updateModeration: (id, status) => request(`/moderation/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  createModeration: (data) => request('/admin/moderation', { method: 'POST', body: JSON.stringify(data) }),
  getMessages: () => request('/messages'),
  deleteMessage: (id) => request(`/admin/messages/${id}`, { method: 'DELETE' }),

  // Seller Feedback Governance
  getFeedbacks: () => request('/admin/feedbacks'),
  reviewFeedback: (id, data) => request(`/admin/feedbacks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFeedback: (id) => request(`/admin/feedbacks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // PostgreSQL Database Console
  getPostgresInfo: () => request('/admin/postgres/info'),
  updatePostgresConfig: (cfg) => request('/admin/postgres/config', { method: 'PUT', body: JSON.stringify(cfg) }),
  getPostgresTables: () => request('/admin/postgres/tables'),
  getPostgresTableRows: (table) => request(`/admin/postgres/tables/${encodeURIComponent(table)}`),
  deletePostgresRow: (table, id) => request(`/admin/postgres/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  runSqlQuery: (sql) => request('/admin/postgres/query', { method: 'POST', body: JSON.stringify({ sql }) }),
  getPostgresSchemaSql: () => request('/admin/postgres/schema.sql'),

  // Settings, Logs, Reset
  getSettings: () => request('/admin/settings'),
  updateSettings: (settings) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  getAuditLogs: () => request('/admin/audit-logs'),
  resetDatabase: () => request('/reset', { method: 'POST' }),
};
