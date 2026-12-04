import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { pgEngine } from './engine.js';
import {
  seedDatabase,
  getDefaultSettings,
  getDefaultPgConfig,
} from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.resolve(__dirname, '../schema.sql');

const CAMEL_TO_SNAKE_COLS = {
  leadTime: 'lead_time',
  sellerId: 'seller_id',
  sellerName: 'seller_name',
  sellerVerified: 'seller_verified',
  reviewsCount: 'reviews_count',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  materialName: 'material_name',
  targetPrice: 'target_price',
  deliveryLocation: 'delivery_location',
  paymentTerms: 'payment_terms',
  complianceNeeded: 'compliance_needed',
  buyerId: 'buyer_id',
  buyerName: 'buyer_name',
  buyerContact: 'buyer_contact',
  invitedSellers: 'invited_sellers',
  viewedCount: 'viewed_count',
  rfqId: 'rfq_id',
  quotedQuantity: 'quoted_quantity',
  unitPrice: 'unit_price',
  deliveryCharge: 'delivery_charge',
  totalAmount: 'total_amount',
  deliveryTerms: 'delivery_terms',
  specsNote: 'specs_note',
  sellerNotes: 'seller_notes',
  submittedAt: 'submitted_at',
  orderNumber: 'order_number',
  materialId: 'material_id',
  materialTitle: 'material_title',
  gstAmount: 'gst_amount',
  freightAmount: 'freight_amount',
  placedAt: 'placed_at',
  expectedDelivery: 'expected_delivery',
  deliveryAddress: 'delivery_address',
  paymentStatus: 'payment_status',
  rfqRef: 'rfq_ref',
  quotationRef: 'quotation_ref',
  trackingNumber: 'tracking_number',
  disputeReason: 'dispute_reason',
  trackingSteps: 'tracking_steps',
  threadId: 'thread_id',
  threadTitle: 'thread_title',
  senderId: 'sender_id',
  senderRole: 'sender_role',
  materialRef: 'material_ref',
  targetId: 'target_id',
  orderId: 'order_id',
  adminNote: 'admin_note',
  reviewedBy: 'reviewed_by',
  reviewedAt: 'reviewed_at',
};

const TABLE_CATALOG = {
  users: {
    columns: ['id', 'email', 'name', 'role', 'company', 'verified', 'suspended', 'location', 'gstin', 'createdAt'],
    orderBy: 'created_at DESC',
    pk: 'id',
  },
  materials: {
    columns: ['id', 'sku', 'title', 'category', 'price', 'unit', 'moq', 'stock', 'sellerName', 'status'],
    orderBy: 'created_at DESC',
    pk: 'id',
  },
  rfqs: {
    columns: ['id', 'title', 'materialName', 'category', 'quantity', 'targetPrice', 'buyerName', 'status', 'deadline'],
    orderBy: 'created_at DESC',
    pk: 'id',
  },
  quotations: {
    columns: ['id', 'rfqId', 'sellerName', 'quotedQuantity', 'unitPrice', 'totalAmount', 'leadTime', 'status'],
    orderBy: 'submitted_at DESC',
    pk: 'id',
  },
  orders: {
    columns: ['id', 'orderNumber', 'materialTitle', 'buyerName', 'sellerName', 'totalAmount', 'status', 'paymentStatus'],
    orderBy: 'placed_at DESC',
    pk: 'id',
  },
  messages: {
    columns: ['id', 'threadId', 'sender', 'senderRole', 'recipient', 'text', 'timestamp'],
    orderBy: 'timestamp DESC',
    pk: 'id',
  },
  moderation_queue: {
    columns: ['id', 'type', 'entity', 'seller', 'reason', 'status', 'createdAt'],
    orderBy: 'created_at DESC',
    pk: 'id',
  },
  audit_logs: {
    columns: ['id', 'actor', 'action', 'target', 'details', 'timestamp'],
    orderBy: 'timestamp DESC',
    pk: 'id',
  },
  platform_settings: {
    columns: ['key', 'value', 'updatedAt'],
    orderBy: 'key ASC',
    pk: 'key',
    isKv: true,
  },
  seller_feedbacks: {
    columns: ['id', 'orderNumber', 'sellerName', 'buyerName', 'rating', 'title', 'status', 'createdAt'],
    orderBy: 'created_at DESC',
    pk: 'id',
  },
};

function genId(prefix) {
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${Date.now().toString().slice(-5)}${rand}`;
}

function isoDate(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().split('T')[0];
  return String(val).split('T')[0];
}

function isoTimestamp(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function toUser(row, includePassword = false) {
  if (!row) return null;
  const user = {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    company: row.company,
    designation: row.designation,
    verified: Boolean(row.verified),
    suspended: Boolean(row.suspended),
    phone: row.phone,
    location: row.location,
    gstin: row.gstin,
    createdAt: isoTimestamp(row.created_at),
  };
  if (includePassword) user.password = row.password;
  return user;
}

function toMaterial(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    sku: row.sku,
    category: row.category,
    price: Number(row.price),
    currency: row.currency || 'INR',
    unit: row.unit || 'kg',
    moq: Number(row.moq || 1),
    leadTime: row.lead_time,
    stock: Number(row.stock || 0),
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerVerified: Boolean(row.seller_verified),
    rating: Number(row.rating ?? 5.0),
    reviewsCount: Number(row.reviews_count ?? 0),
    status: row.status,
    symbol: row.symbol || '◈',
    description: row.description,
    specs: typeof row.specs === 'string' ? JSON.parse(row.specs) : row.specs || {},
    createdAt: isoTimestamp(row.created_at),
    updatedAt: isoTimestamp(row.updated_at),
  };
}

function toRfq(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    materialName: row.material_name,
    category: row.category,
    quantity: Number(row.quantity),
    unit: row.unit || 'kg',
    grade: row.grade,
    specs: row.specs,
    substitutes: row.substitutes,
    targetPrice: row.target_price !== null && row.target_price !== undefined ? Number(row.target_price) : 0,
    currency: row.currency || 'INR',
    deliveryLocation: row.delivery_location,
    deadline: isoDate(row.deadline),
    packaging: row.packaging,
    paymentTerms: row.payment_terms,
    complianceNeeded: row.compliance_needed,
    status: row.status,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerContact: row.buyer_contact,
    invitedSellers: Number(row.invited_sellers || 0),
    viewedCount: Number(row.viewed_count || 0),
    bidsCount: row.bids_count !== undefined ? Number(row.bids_count) : undefined,
    createdAt: isoTimestamp(row.created_at),
    updatedAt: isoTimestamp(row.updated_at),
  };
}

function toQuotation(row) {
  if (!row) return null;
  return {
    id: row.id,
    rfqId: row.rfq_id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerVerified: Boolean(row.seller_verified),
    rating: Number(row.rating ?? 4.8),
    quotedQuantity: Number(row.quoted_quantity),
    unitPrice: Number(row.unit_price),
    deliveryCharge: Number(row.delivery_charge || 0),
    totalAmount: Number(row.total_amount),
    currency: row.currency || 'INR',
    leadTime: row.lead_time,
    paymentTerms: row.payment_terms,
    deliveryTerms: row.delivery_terms,
    validity: isoDate(row.validity),
    packaging: row.packaging,
    specsNote: row.specs_note,
    sellerNotes: row.seller_notes,
    status: row.status,
    submittedAt: isoTimestamp(row.submitted_at),
  };
}

function toOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderNumber: row.order_number,
    materialId: row.material_id,
    materialTitle: row.material_title,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    quantity: Number(row.quantity),
    unit: row.unit || 'kg',
    unitPrice: Number(row.unit_price),
    gstAmount: Number(row.gst_amount || 0),
    freightAmount: Number(row.freight_amount || 0),
    totalAmount: Number(row.total_amount),
    currency: row.currency || 'INR',
    status: row.status,
    placedAt: isoTimestamp(row.placed_at),
    expectedDelivery: isoDate(row.expected_delivery),
    deliveryAddress: row.delivery_address,
    paymentStatus: row.payment_status,
    rfqRef: row.rfq_ref,
    quotationRef: row.quotation_ref,
    carrier: row.carrier,
    trackingNumber: row.tracking_number,
    disputeReason: row.dispute_reason,
    trackingSteps:
      typeof row.tracking_steps === 'string'
        ? JSON.parse(row.tracking_steps)
        : row.tracking_steps || [],
  };
}

function toMessage(row) {
  if (!row) return null;
  return {
    id: row.id,
    threadId: row.thread_id,
    threadTitle: row.thread_title,
    senderId: row.sender_id,
    sender: row.sender,
    senderRole: row.sender_role,
    recipient: row.recipient,
    rfqRef: row.rfq_ref,
    materialRef: row.material_ref,
    text: row.text,
    timestamp: isoTimestamp(row.timestamp),
  };
}

function toModeration(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    entity: row.entity,
    seller: row.seller,
    targetId: row.target_id,
    reason: row.reason,
    status: row.status,
    createdAt: isoTimestamp(row.created_at),
  };
}

function toAuditLog(row) {
  if (!row) return null;
  return {
    id: row.id,
    actor: row.actor,
    action: row.action,
    target: row.target,
    details: row.details,
    timestamp: isoTimestamp(row.timestamp),
  };
}

function toFeedback(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.order_id,
    orderNumber: row.order_number,
    materialId: row.material_id,
    materialTitle: row.material_title,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    rating: Number(row.rating),
    title: row.title,
    comment: row.comment,
    tags: typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags || [],
    status: row.status,
    adminNote: row.admin_note,
    reviewedBy: row.reviewed_by,
    reviewedAt: isoTimestamp(row.reviewed_at),
    createdAt: isoTimestamp(row.created_at),
  };
}

function matchesActor(rowId, rowName, user) {
  if (!user) return false;
  if (rowId && rowId === user.id) return true;
  const candidateNames = [user.name, user.company].filter(Boolean).map((s) => s.toLowerCase().trim());
  const target = (rowName || '').toLowerCase().trim();
  return candidateNames.includes(target);
}

// Rewrite camelCase SQL column names outside string literals for Admin SQL Runner compatibility
function rewriteCamelColumnsInSql(sql) {
  const parts = sql.split(/('(?:''|[^'])*')/g);
  const selectMatch = sql.match(/^\s*SELECT\s+([\s\S]+?)\s+FROM\s+/i);
  let selectEndIndex = -1;
  if (selectMatch) {
    selectEndIndex = sql.toUpperCase().indexOf(' FROM ');
  }

  let runningOffset = 0;
  return parts
    .map((segment, idx) => {
      const segStart = runningOffset;
      runningOffset += segment.length;
      if (idx % 2 === 1) return segment; // Inside single quotes

      const inSelectList = selectEndIndex > -1 && segStart < selectEndIndex;
      let updated = segment;
      for (const [camel, snake] of Object.entries(CAMEL_TO_SNAKE_COLS)) {
        const regex = new RegExp(`\\b${camel}\\b(?!\\s+AS\\b)`, 'g');
        if (inSelectList) {
          updated = updated.replace(regex, `${snake} AS "${camel}"`);
        } else {
          updated = updated.replace(regex, snake);
        }
      }
      return updated;
    })
    .join('');
}

export const repo = {
  async init() {
    await pgEngine.init();
    await seedDatabase(pgEngine, { forceReset: false });
  },

  async reset() {
    await seedDatabase(pgEngine, { forceReset: true });
    return this.getAdminOverview();
  },

  async ping() {
    await pgEngine.query('SELECT 1');
    return true;
  },

  // ================= SETTINGS & AUDIT =================
  async getSettings() {
    const res = await pgEngine.query("SELECT value FROM platform_settings WHERE key = 'general'");
    if (res.rows.length === 0) return getDefaultSettings();
    const val = res.rows[0].value;
    return typeof val === 'string' ? JSON.parse(val) : { ...getDefaultSettings(), ...val };
  },

  async updateSettings(updates, actor) {
    const current = await this.getSettings();
    const next = {
      ...current,
      ...updates,
      platformFeePercent: Number(updates.platformFeePercent ?? current.platformFeePercent),
      gstRatePercent: Number(updates.gstRatePercent ?? current.gstRatePercent),
    };
    await pgEngine.query(
      `INSERT INTO platform_settings (key, value, updated_at)
       VALUES ('general', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(next)]
    );
    await this.addAuditLog(actor, 'SETTINGS_UPDATED', 'platform_settings', 'Updated platform governance settings');
    return next;
  },

  async getPostgresConfig() {
    const base = getDefaultPgConfig();
    if (base.connectionUrlConfigured) {
      return base;
    }
    const res = await pgEngine.query("SELECT value FROM platform_settings WHERE key = 'postgres_config'");
    if (res.rows.length === 0) return base;
    const val = res.rows[0].value;
    return { ...base, ...(typeof val === 'string' ? JSON.parse(val) : val) };
  },

  async updatePostgresConfig(updates, actor) {
    const current = await this.getPostgresConfig();
    const next = {
      ...current,
      ...updates,
      port: Number(updates.port ?? current.port ?? 5432),
    };
    await pgEngine.query(
      `INSERT INTO platform_settings (key, value, updated_at)
       VALUES ('postgres_config', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(next)]
    );
    pgEngine.updateRuntimeConfig(next);
    await this.addAuditLog(actor, 'POSTGRES_CONFIG', next.database, `Updated host=${next.host}:${next.port}`);
    return next;
  },

  async addAuditLog(actor, action, target, details) {
    const id = genId('LOG');
    const res = await pgEngine.query(
      `INSERT INTO audit_logs (id, actor, action, target, details, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [id, actor || 'System', action, target || '-', details || '']
    );
    return toAuditLog(res.rows[0]);
  },

  async getAuditLogs(limit = 200) {
    const res = await pgEngine.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT $1', [limit]);
    return res.rows.map(toAuditLog);
  },

  // ================= USERS & AUTH =================
  async getUsers(filters = {}) {
    const conditions = [];
    const params = [];
    if (filters.role && filters.role !== 'all') {
      params.push(filters.role);
      conditions.push(`role = $${params.length}`);
    }
    if (filters.q) {
      params.push(`%${filters.q.trim()}%`);
      const idx = params.length;
      conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx} OR COALESCE(company, '') ILIKE $${idx})`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pgEngine.query(`SELECT * FROM users ${where} ORDER BY created_at DESC`, params);
    return res.rows.map((r) => toUser(r, false));
  },

  async getUserById(id) {
    const res = await pgEngine.query('SELECT * FROM users WHERE id = $1', [id]);
    return toUser(res.rows[0], false);
  },

  async getUserByEmail(email, includePassword = false) {
    const res = await pgEngine.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    return toUser(res.rows[0], includePassword);
  },

  async addUser(userData, { allowAdmin = false } = {}) {
    const email = (userData.email || '').toLowerCase().trim();
    if (!email || !userData.password) {
      const err = new Error('Email and password are required');
      err.status = 400;
      throw err;
    }
    if (String(userData.password).length < 6) {
      const err = new Error('Password must be at least 6 characters long');
      err.status = 400;
      throw err;
    }

    const role = (userData.role || 'buyer').toLowerCase();
    if (!['buyer', 'seller', 'admin'].includes(role)) {
      const err = new Error('Invalid account role');
      err.status = 400;
      throw err;
    }
    if (role === 'admin' && !allowAdmin) {
      const err = new Error('Self-registration as admin is forbidden');
      err.status = 403;
      throw err;
    }

    const existing = await this.getUserByEmail(email);
    if (existing) {
      const err = new Error('An account with this email address already exists');
      err.status = 409;
      throw err;
    }

    const hashedPassword = await bcrypt.hash(String(userData.password), 10);
    const id = genId('USR');
    const name = (userData.name || userData.company || 'Enterprise User').trim();
    const company = (userData.company || name).trim();
    const verified = userData.verified !== undefined ? Boolean(userData.verified) : false;

    const res = await pgEngine.query(
      `INSERT INTO users (id, email, password, name, role, company, designation, verified, suspended, phone, location, gstin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        id,
        email,
        hashedPassword,
        name,
        role,
        company,
        userData.designation || (role === 'seller' ? 'Commercial Sales Director' : 'Procurement Manager'),
        verified,
        false,
        userData.phone || '+91 98000 00000',
        userData.location || 'India',
        userData.gstin || null,
      ]
    );

    const created = toUser(res.rows[0], false);

    // Automatically open KYC ticket for newly registered non-verified businesses
    if (!verified && role !== 'admin') {
      await pgEngine.query(
        `INSERT INTO moderation_queue (id, type, entity, seller, target_id, reason, status)
         VALUES ($1, 'Business', $2, $3, $4, $5, 'Pending')`,
        [
          genId('MOD'),
          created.company || created.name,
          created.name,
          created.id,
          `New ${role} registration KYC & GSTIN verification (${created.email})`,
        ]
      );
    }

    return created;
  },

  async authenticate(email, password) {
    const res = await pgEngine.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (res.rows.length === 0) return null;

    const row = res.rows[0];
    let passwordMatches = false;
    if (row.password && row.password.startsWith('$2')) {
      passwordMatches = await bcrypt.compare(String(password), row.password);
    } else if (row.password === password) {
      // Upgrade legacy plaintext row to bcrypt seamlessly
      passwordMatches = true;
      const rehash = await bcrypt.hash(String(password), 10);
      await pgEngine.query('UPDATE users SET password = $1 WHERE id = $2', [rehash, row.id]);
    }

    if (!passwordMatches) return null;
    if (row.suspended) {
      const err = new Error('This account has been suspended by an administrator');
      err.status = 403;
      throw err;
    }

    return toUser(row, false);
  },

  async updateUser(id, updates, actor) {
    const existingRes = await pgEngine.query('SELECT * FROM users WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return null;
    const current = existingRes.rows[0];

    if (current.email.toLowerCase() === 'anvi@admin.in' && (updates.suspended || (updates.role && updates.role !== 'admin'))) {
      const err = new Error('Cannot suspend or demote primary Super Admin account (anvi@admin.in)');
      err.status = 400;
      throw err;
    }

    const next = {
      name: updates.name ?? current.name,
      role: updates.role ?? current.role,
      company: updates.company ?? current.company,
      designation: updates.designation ?? current.designation,
      verified: updates.verified !== undefined ? Boolean(updates.verified) : current.verified,
      suspended: updates.suspended !== undefined ? Boolean(updates.suspended) : current.suspended,
      phone: updates.phone ?? current.phone,
      location: updates.location ?? current.location,
      gstin: updates.gstin !== undefined ? updates.gstin : current.gstin,
    };

    const updatedRes = await pgEngine.withTransaction(async (tx) => {
      const res = await tx.query(
        `UPDATE users
         SET name=$1, role=$2, company=$3, designation=$4, verified=$5, suspended=$6, phone=$7, location=$8, gstin=$9
         WHERE id=$10
         RETURNING *`,
        [
          next.name,
          next.role,
          next.company,
          next.designation,
          next.verified,
          next.suspended,
          next.phone,
          next.location,
          next.gstin,
          id,
        ]
      );

      // Keep seller_verified consistent across materials & pending quotations
      if (updates.verified !== undefined) {
        await tx.query(
          `UPDATE materials SET seller_verified = $1
           WHERE seller_id = $2 OR LOWER(seller_name) = LOWER($3)`,
          [next.verified, id, current.name]
        );
        await tx.query(
          `UPDATE quotations SET seller_verified = $1
           WHERE seller_id = $2 OR LOWER(seller_name) = LOWER($3)`,
          [next.verified, id, current.name]
        );
      }

      return res.rows[0];
    });

    await this.addAuditLog(
      actor,
      'USER_UPDATED',
      current.email,
      `Updated role=${next.role}, verified=${next.verified}, suspended=${next.suspended}`
    );
    return toUser(updatedRes, false);
  },

  async deleteUser(id, actor) {
    const existingRes = await pgEngine.query('SELECT * FROM users WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return false;
    const target = existingRes.rows[0];
    if (target.email.toLowerCase() === 'anvi@admin.in') {
      const err = new Error('Cannot delete primary Super Admin account (anvi@admin.in)');
      err.status = 400;
      throw err;
    }
    await pgEngine.query('DELETE FROM users WHERE id = $1', [id]);
    await this.addAuditLog(actor, 'USER_DELETED', target.email, `Removed account ${target.id}`);
    return true;
  },

  // ================= MATERIALS =================
  async getMaterials(filters = {}, viewer = null) {
    const conditions = [];
    const params = [];

    const wantsMine = filters.mine === 'true' || filters.mine === true;
    const includeAll = filters.includeAll === 'true' || filters.includeAll === true || viewer?.role === 'admin';

    if (wantsMine && viewer) {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      conditions.push(`(seller_id = $1 OR LOWER(seller_name) = LOWER($2) OR LOWER(seller_name) = LOWER($3))`);
    } else if (!includeAll && !filters.status) {
      // Public storefront & buyers only see Admin-approved Published materials
      conditions.push(`status = 'Published'`);
    }

    if (filters.status && filters.status !== 'All') {
      params.push(filters.status);
      conditions.push(`LOWER(status) = LOWER($${params.length})`);
    }
    if (filters.q) {
      params.push(`%${filters.q.trim()}%`);
      const idx = params.length;
      conditions.push(`(title ILIKE $${idx} OR category ILIKE $${idx} OR seller_name ILIKE $${idx} OR sku ILIKE $${idx})`);
    }
    if (filters.category && filters.category !== 'All categories' && filters.category !== 'All') {
      params.push(filters.category);
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }
    if (filters.maxPrice) {
      params.push(Number(filters.maxPrice));
      conditions.push(`price <= $${params.length}`);
    }
    if (filters.verified === 'true' || filters.verified === true) {
      conditions.push(`seller_verified = TRUE`);
    }
    if (filters.inStock === 'true' || filters.inStock === true) {
      conditions.push(`stock > 0`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pgEngine.query(`SELECT * FROM materials ${where} ORDER BY created_at DESC`, params);
    return res.rows.map(toMaterial);
  },

  async getMaterialById(id) {
    const res = await pgEngine.query('SELECT * FROM materials WHERE id = $1', [id]);
    return toMaterial(res.rows[0]);
  },

  async addMaterial(material, actorUser = null) {
    const settings = await this.getSettings();
    const id = genId('MAT');
    const sku =
      material.sku ||
      `TL-${(material.category || 'GEN').slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const sellerId = actorUser?.role === 'seller' ? actorUser.id : material.sellerId || null;
    const sellerName =
      actorUser?.role === 'seller'
        ? actorUser.name || actorUser.company
        : material.sellerName || 'Verified Supplier';
    const sellerVerified =
      actorUser?.role === 'seller'
        ? Boolean(actorUser.verified)
        : Boolean(material.sellerVerified ?? true);

    const autoPublish =
      actorUser?.role === 'admin' ||
      (Boolean(settings.autoApproveVerifiedSellers) && sellerVerified);
    const status = material.status && actorUser?.role === 'admin'
      ? material.status
      : autoPublish
      ? 'Published'
      : 'Pending review';

    const specs = material.specs || {
      grade: material.grade || 'Industrial Prime Grade',
      packaging: 'Standard industrial packaging',
      compliance: 'ISO 9001 certified',
    };

    const created = await pgEngine.withTransaction(async (tx) => {
      const res = await tx.query(
        `INSERT INTO materials
         (id, title, sku, category, price, currency, unit, moq, lead_time, stock, seller_id, seller_name, seller_verified, rating, reviews_count, status, symbol, description, specs)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb)
         RETURNING *`,
        [
          id,
          material.title.trim(),
          sku,
          material.category,
          Number(material.price),
          material.currency || 'INR',
          material.unit || 'kg',
          Number(material.moq || 1),
          material.leadTime || '5–10 days',
          Number(material.stock ?? 0),
          sellerId,
          sellerName,
          sellerVerified,
          Number(material.rating ?? 5.0),
          Number(material.reviewsCount ?? 0),
          status,
          material.symbol || '◈',
          material.description || '',
          JSON.stringify(specs),
        ]
      );

      if (status === 'Pending review') {
        await tx.query(
          `INSERT INTO moderation_queue (id, type, entity, seller, target_id, reason, status)
           VALUES ($1, 'Listing', $2, $3, $4, $5, 'Pending')`,
          [
            genId('MOD'),
            material.title.trim(),
            sellerName,
            id,
            `New supplier listing (${sku}) awaiting compliance review`,
          ]
        );
      }

      return res.rows[0];
    });

    await this.addAuditLog(
      actorUser ? `${actorUser.name} (${actorUser.email})` : sellerName,
      'MATERIAL_CREATED',
      id,
      `Created "${created.title}" (${status})`
    );
    return toMaterial(created);
  },

  async updateMaterial(id, updates, actorUser = null) {
    const existingRes = await pgEngine.query('SELECT * FROM materials WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return null;
    const current = existingRes.rows[0];

    if (actorUser && actorUser.role !== 'admin') {
      const owns = matchesActor(current.seller_id, current.seller_name, actorUser);
      if (!owns) {
        const err = new Error('Forbidden: You can only modify your own material listings');
        err.status = 403;
        throw err;
      }
    }

    const nextStatus =
      actorUser?.role === 'admin'
        ? updates.status ?? current.status
        : current.status === 'Suspended'
        ? 'Suspended'
        : current.status;

    const mergedSpecs =
      updates.specs !== undefined
        ? updates.specs
        : typeof current.specs === 'string'
        ? JSON.parse(current.specs)
        : current.specs || {};

    const res = await pgEngine.query(
      `UPDATE materials
       SET title=$1, category=$2, price=$3, unit=$4, moq=$5, lead_time=$6, stock=$7, status=$8, description=$9, specs=$10::jsonb, updated_at=NOW()
       WHERE id=$11
       RETURNING *`,
      [
        updates.title ?? current.title,
        updates.category ?? current.category,
        Number(updates.price ?? current.price),
        updates.unit ?? current.unit,
        Number(updates.moq ?? current.moq),
        updates.leadTime ?? current.lead_time,
        Number(updates.stock ?? current.stock),
        nextStatus,
        updates.description ?? current.description,
        JSON.stringify(mergedSpecs),
        id,
      ]
    );

    if (actorUser?.role === 'admin') {
      await this.addAuditLog(`${actorUser.name} (${actorUser.email})`, 'MATERIAL_UPDATED', id, `Updated ${res.rows[0].title}`);
    }
    return toMaterial(res.rows[0]);
  },

  async updateMaterialStatus(id, status, actor) {
    const res = await pgEngine.query(
      `UPDATE materials SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (res.rows.length === 0) return null;
    const mat = toMaterial(res.rows[0]);
    await this.addAuditLog(actor, 'MATERIAL_STATUS', mat.id, `${mat.title} -> ${status}`);
    return mat;
  },

  async deleteMaterial(id, actorUser = null) {
    const existingRes = await pgEngine.query('SELECT * FROM materials WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return false;
    const current = existingRes.rows[0];

    if (actorUser && actorUser.role !== 'admin') {
      const owns = matchesActor(current.seller_id, current.seller_name, actorUser);
      if (!owns) {
        const err = new Error('Forbidden: You can only delete your own material listings');
        err.status = 403;
        throw err;
      }
    }

    await pgEngine.query('DELETE FROM materials WHERE id = $1', [id]);
    if (actorUser?.role === 'admin') {
      await this.addAuditLog(`${actorUser.name} (${actorUser.email})`, 'MATERIAL_DELETED', id, `Deleted ${current.title}`);
    }
    return true;
  },

  // ================= RFQS =================
  async getRfqs(viewer = null) {
    let sql = `
      SELECT r.*,
        (SELECT COUNT(*)::int FROM quotations q WHERE q.rfq_id = r.id) AS bids_count
      FROM rfqs r
    `;
    const params = [];

    if (viewer?.role === 'buyer') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      sql += ` WHERE r.buyer_id = $1 OR LOWER(r.buyer_name) = LOWER($2) OR LOWER(r.buyer_name) = LOWER($3)`;
    } else if (viewer?.role === 'seller') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      sql += ` WHERE r.status IN ('Receiving responses', 'Under review')
               OR EXISTS (SELECT 1 FROM quotations q WHERE q.rfq_id = r.id AND (q.seller_id = $1 OR LOWER(q.seller_name) = LOWER($2) OR LOWER(q.seller_name) = LOWER($3)))`;
    }

    sql += ` ORDER BY r.created_at DESC`;
    const res = await pgEngine.query(sql, params);
    return res.rows.map(toRfq);
  },

  async getRfqById(id, viewer = null) {
    const rfqRes = await pgEngine.query(
      `SELECT r.*,
        (SELECT COUNT(*)::int FROM quotations q WHERE q.rfq_id = r.id) AS bids_count
       FROM rfqs r WHERE r.id = $1`,
      [id]
    );
    if (rfqRes.rows.length === 0) return null;
    const rfq = toRfq(rfqRes.rows[0]);

    let quoteSql = 'SELECT * FROM quotations WHERE rfq_id = $1';
    const qParams = [id];

    // Sealed-bid confidentiality: sellers see ONLY their own quotation on this RFQ!
    if (viewer?.role === 'seller') {
      qParams.push(viewer.id, viewer.name, viewer.company || viewer.name);
      quoteSql += ' AND (seller_id = $2 OR LOWER(seller_name) = LOWER($3) OR LOWER(seller_name) = LOWER($4))';
    } else if (!viewer) {
      // Unauthenticated public visitor sees zero confidential bids
      quoteSql += ' AND 1 = 0';
    } else if (viewer.role === 'buyer' && !matchesActor(rfq.buyerId, rfq.buyerName, viewer)) {
      // Another buyer cannot snoop on someone else's sealed bids
      quoteSql += ' AND 1 = 0';
    }

    quoteSql += ' ORDER BY submitted_at DESC';
    const qRes = await pgEngine.query(quoteSql, qParams);
    return {
      ...rfq,
      quotations: qRes.rows.map(toQuotation),
    };
  },

  async addRfq(rfq, actorUser = null) {
    const settings = await this.getSettings();
    if (settings.maintenanceMode) {
      const err = new Error('Platform is currently in maintenance mode. New RFQs are temporarily paused.');
      err.status = 503;
      throw err;
    }

    if (actorUser && actorUser.role === 'buyer' && settings.requireKycForRfqs && !actorUser.verified) {
      const err = new Error('KYC verification is required before publishing RFQs. Please ask an administrator to verify your account.');
      err.status = 403;
      throw err;
    }

    const seqRes = await pgEngine.query('SELECT COUNT(*)::int AS cnt FROM rfqs');
    const id = `RFQ-${1050 + (seqRes.rows[0]?.cnt || 0) + Math.floor(Math.random() * 10)}`;

    const buyerId = actorUser?.id || rfq.buyerId || null;
    const buyerName = actorUser?.company || actorUser?.name || rfq.buyerName || 'Enterprise Buyer';
    const buyerContact = actorUser?.email || rfq.buyerContact || '';

    const sellerCountRes = await pgEngine.query(
      "SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'seller' AND verified = TRUE"
    );
    const invitedSellers = Math.max(3, sellerCountRes.rows[0]?.cnt || 5);

    const res = await pgEngine.query(
      `INSERT INTO rfqs
       (id, title, material_name, category, quantity, unit, grade, specs, substitutes, target_price, currency, delivery_location, deadline, packaging, payment_terms, compliance_needed, status, buyer_id, buyer_name, buyer_contact, invited_sellers, viewed_count)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       RETURNING *`,
      [
        id,
        rfq.title.trim(),
        rfq.materialName.trim(),
        rfq.category || 'Polymers',
        Number(rfq.quantity),
        rfq.unit || 'kg',
        rfq.grade || 'Industrial Grade',
        rfq.specs || '',
        rfq.substitutes || null,
        Number(rfq.targetPrice || 0),
        rfq.currency || 'INR',
        rfq.deliveryLocation || '',
        rfq.deadline || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        rfq.packaging || null,
        rfq.paymentTerms || 'Net 30 days after inspection',
        rfq.complianceNeeded || null,
        'Receiving responses',
        buyerId,
        buyerName,
        buyerContact,
        invitedSellers,
        1,
      ]
    );

    const created = toRfq(res.rows[0]);
    await this.addAuditLog(
      actorUser ? `${actorUser.name} (${actorUser.email})` : buyerName,
      'RFQ_CREATED',
      created.id,
      `Published "${created.materialName}" (${created.quantity} ${created.unit})`
    );
    return created;
  },

  async updateRfqStatus(id, status, actorUser = null) {
    const existingRes = await pgEngine.query('SELECT * FROM rfqs WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return null;
    const current = existingRes.rows[0];

    if (actorUser && actorUser.role !== 'admin') {
      if (!matchesActor(current.buyer_id, current.buyer_name, actorUser)) {
        const err = new Error('Forbidden: Only the RFQ owner or an administrator can change RFQ status');
        err.status = 403;
        throw err;
      }
    }

    const res = await pgEngine.query(
      'UPDATE rfqs SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (actorUser?.role === 'admin') {
      await this.addAuditLog(`${actorUser.name} (${actorUser.email})`, 'RFQ_STATUS', id, `${current.title} -> ${status}`);
    }
    return toRfq(res.rows[0]);
  },

  async deleteRfq(id, actor) {
    const existingRes = await pgEngine.query('SELECT * FROM rfqs WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return false;
    const rfq = existingRes.rows[0];
    await pgEngine.query('DELETE FROM rfqs WHERE id = $1', [id]); // Cascades quotations
    await this.addAuditLog(actor, 'RFQ_DELETED', id, `Deleted RFQ "${rfq.title}" and linked bids`);
    return true;
  },

  // ================= QUOTATIONS =================
  async getQuotations(rfqId = null, viewer = null) {
    const conditions = [];
    const params = [];

    if (rfqId) {
      params.push(rfqId);
      conditions.push(`q.rfq_id = $${params.length}`);
    }

    if (viewer?.role === 'seller') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      const i = params.length;
      conditions.push(`(q.seller_id = $${i - 2} OR LOWER(q.seller_name) = LOWER($${i - 1}) OR LOWER(q.seller_name) = LOWER($${i}))`);
    } else if (viewer?.role === 'buyer') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      const i = params.length;
      conditions.push(`(r.buyer_id = $${i - 2} OR LOWER(r.buyer_name) = LOWER($${i - 1}) OR LOWER(r.buyer_name) = LOWER($${i}))`);
    } else if (!viewer) {
      return [];
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pgEngine.query(
      `SELECT q.* FROM quotations q JOIN rfqs r ON q.rfq_id = r.id ${where} ORDER BY q.submitted_at DESC`,
      params
    );
    return res.rows.map(toQuotation);
  },

  async addQuotation(quote, actorUser = null) {
    const settings = await this.getSettings();
    if (settings.maintenanceMode) {
      const err = new Error('Platform is currently in maintenance mode. Quotation submission is paused.');
      err.status = 503;
      throw err;
    }

    const rfqRes = await pgEngine.query('SELECT * FROM rfqs WHERE id = $1', [quote.rfqId]);
    if (rfqRes.rows.length === 0) {
      const err = new Error('Target RFQ not found');
      err.status = 404;
      throw err;
    }
    const rfq = rfqRes.rows[0];
    if (['Awarded', 'Closed'].includes(rfq.status)) {
      const err = new Error(`Cannot submit quotation because RFQ ${rfq.id} is already ${rfq.status}`);
      err.status = 409;
      throw err;
    }

    const sellerId = actorUser?.role === 'seller' ? actorUser.id : quote.sellerId || null;
    const sellerName =
      actorUser?.role === 'seller'
        ? actorUser.name || actorUser.company
        : quote.sellerName || 'Verified Supplier';
    const sellerVerified =
      actorUser?.role === 'seller'
        ? Boolean(actorUser.verified)
        : Boolean(quote.sellerVerified ?? true);

    const quotedQuantity = Number(quote.quotedQuantity);
    const unitPrice = Number(quote.unitPrice);
    const deliveryCharge = Number(quote.deliveryCharge || 0);
    const totalAmount = Number(quote.totalAmount || quotedQuantity * unitPrice + deliveryCharge);

    const result = await pgEngine.withTransaction(async (tx) => {
      // Check if seller already submitted an active quote for this RFQ; revise it cleanly if not Awarded
      const existingQ = await tx.query(
        `SELECT * FROM quotations
         WHERE rfq_id = $1 AND (seller_id = $2 OR LOWER(seller_name) = LOWER($3)) AND status NOT IN ('Awarded', 'Rejected')`,
        [quote.rfqId, sellerId, sellerName]
      );

      let savedRow;
      if (existingQ.rows.length > 0) {
        const existingId = existingQ.rows[0].id;
        const upd = await tx.query(
          `UPDATE quotations
           SET quoted_quantity=$1, unit_price=$2, delivery_charge=$3, total_amount=$4, lead_time=$5,
               payment_terms=$6, delivery_terms=$7, validity=$8, packaging=$9, specs_note=$10, seller_notes=$11,
               status='Submitted', submitted_at=NOW()
           WHERE id=$12
           RETURNING *`,
          [
            quotedQuantity,
            unitPrice,
            deliveryCharge,
            totalAmount,
            quote.leadTime || '5–7 days',
            quote.paymentTerms || 'Net 30 days',
            quote.deliveryTerms || 'Delivered to buyer location',
            quote.validity || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
            quote.packaging || 'Standard industrial packaging',
            quote.specsNote || '',
            quote.sellerNotes || '',
            existingId,
          ]
        );
        savedRow = upd.rows[0];
      } else {
        const id = genId('QUO');
        const ins = await tx.query(
          `INSERT INTO quotations
           (id, rfq_id, seller_id, seller_name, seller_verified, rating, quoted_quantity, unit_price, delivery_charge, total_amount, currency, lead_time, payment_terms, delivery_terms, validity, packaging, specs_note, seller_notes, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'Submitted')
           RETURNING *`,
          [
            id,
            quote.rfqId,
            sellerId,
            sellerName,
            sellerVerified,
            Number(quote.rating ?? 4.8),
            quotedQuantity,
            unitPrice,
            deliveryCharge,
            totalAmount,
            quote.currency || 'INR',
            quote.leadTime || '5–7 days',
            quote.paymentTerms || 'Net 30 days',
            quote.deliveryTerms || 'Delivered to buyer location',
            quote.validity || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
            quote.packaging || 'Standard industrial packaging',
            quote.specsNote || '',
            quote.sellerNotes || '',
          ]
        );
        savedRow = ins.rows[0];
        await tx.query('UPDATE rfqs SET viewed_count = COALESCE(viewed_count, 0) + 1, updated_at = NOW() WHERE id = $1', [
          quote.rfqId,
        ]);
      }
      return savedRow;
    });

    await this.addAuditLog(
      actorUser ? `${actorUser.name} (${actorUser.email})` : sellerName,
      'QUOTATION_SUBMITTED',
      result.id,
      `${sellerName} bid ₹${totalAmount.toLocaleString('en-IN')} on ${quote.rfqId}`
    );
    return toQuotation(result);
  },

  async shortlistQuotation(quotationId, actorUser = null) {
    const qRes = await pgEngine.query(
      `SELECT q.*, r.buyer_id, r.buyer_name FROM quotations q JOIN rfqs r ON q.rfq_id = r.id WHERE q.id = $1`,
      [quotationId]
    );
    if (qRes.rows.length === 0) return null;
    const row = qRes.rows[0];

    if (actorUser && actorUser.role !== 'admin' && !matchesActor(row.buyer_id, row.buyer_name, actorUser)) {
      const err = new Error('Forbidden: Only the procuring buyer can shortlist quotations for this RFQ');
      err.status = 403;
      throw err;
    }

    const res = await pgEngine.query(
      `UPDATE quotations SET status = 'Shortlisted' WHERE id = $1 RETURNING *`,
      [quotationId]
    );
    return toQuotation(res.rows[0]);
  },

  async awardQuotation(quotationId, actorUser = null) {
    const settings = await this.getSettings();
    const resObj = await pgEngine.withTransaction(async (tx) => {
      const qRes = await tx.query('SELECT * FROM quotations WHERE id = $1 FOR UPDATE', [quotationId]);
      if (qRes.rows.length === 0) return null;
      const quote = qRes.rows[0];

      const rfqRes = await tx.query('SELECT * FROM rfqs WHERE id = $1 FOR UPDATE', [quote.rfq_id]);
      const rfq = rfqRes.rows[0];
      if (!rfq) return null;

      if (actorUser && actorUser.role !== 'admin' && !matchesActor(rfq.buyer_id, rfq.buyer_name, actorUser)) {
        const err = new Error('Forbidden: Only the procuring buyer can award contracts for this RFQ');
        err.status = 403;
        throw err;
      }

      if (rfq.status === 'Awarded') {
        const err = new Error(`RFQ ${rfq.id} has already been awarded`);
        err.status = 409;
        throw err;
      }

      const updQuote = await tx.query(`UPDATE quotations SET status = 'Awarded' WHERE id = $1 RETURNING *`, [quotationId]);
      await tx.query(`UPDATE quotations SET status = 'Not selected' WHERE rfq_id = $1 AND id != $2`, [
        quote.rfq_id,
        quotationId,
      ]);
      await tx.query(`UPDATE rfqs SET status = 'Awarded', updated_at = NOW() WHERE id = $1`, [quote.rfq_id]);

      const orderNum = `ORD-${Math.floor(2100 + Math.random() * 899)}${Date.now().toString().slice(-2)}`;
      const baseAmount = Number(quote.quoted_quantity) * Number(quote.unit_price);
      const freightAmount = Number(quote.delivery_charge || 0);
      const gstAmount = Math.round(baseAmount * ((settings.gstRatePercent || 18) / 100));
      const totalInvoiced = Number(quote.total_amount || baseAmount + freightAmount);
      const expectedDelivery = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

      const trackingSteps = [
        { label: 'Awarded & Placed', date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), completed: true },
        { label: 'Confirmed & QC', date: 'Contract Signed', completed: true },
        { label: 'Dispatched', date: 'Pending dispatch', completed: false },
        { label: 'Delivered', date: 'Scheduled', completed: false },
      ];

      const paymentStatus = settings.escrowEnabled
        ? `Payment Verified (Escrow · ${quote.payment_terms || 'Net 30'})`
        : `Contract Executed (${quote.payment_terms || 'Net 30'})`;

      const ordRes = await tx.query(
        `INSERT INTO orders
         (id, order_number, material_id, material_title, seller_id, seller_name, buyer_id, buyer_name, quantity, unit, unit_price, gst_amount, freight_amount, total_amount, currency, status, expected_delivery, delivery_address, payment_status, rfq_ref, quotation_ref, tracking_steps)
         VALUES ($1,$2,NULL,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'Confirmed',$15,$16,$17,$18,$19,$20::jsonb)
         RETURNING *`,
        [
          orderNum,
          orderNum,
          rfq.material_name,
          quote.seller_id,
          quote.seller_name,
          rfq.buyer_id,
          rfq.buyer_name,
          Number(quote.quoted_quantity),
          rfq.unit || 'kg',
          Number(quote.unit_price),
          gstAmount,
          freightAmount,
          totalInvoiced,
          quote.currency || 'INR',
          expectedDelivery,
          rfq.delivery_location || 'Buyer Logistics Facility',
          paymentStatus,
          rfq.id,
          quote.id,
          JSON.stringify(trackingSteps),
        ]
      );

      await tx.query(
        `INSERT INTO messages (id, thread_id, thread_title, sender_id, sender, sender_role, recipient, rfq_ref, text)
         VALUES ($1,$2,$3,NULL,'System','system',$4,$5,$6)`,
        [
          genId('MSG'),
          `TH-${rfq.id}`,
          `${quote.seller_name} — ${rfq.id} (Awarded)`,
          quote.seller_name,
          rfq.id,
          `Congratulations! Quotation ${quote.id} for ₹${totalInvoiced.toLocaleString('en-IN')} has been awarded by ${rfq.buyer_name}. Purchase Order ${orderNum} is confirmed for fulfillment.`,
        ]
      );

      await tx.query(
        `INSERT INTO audit_logs (id, actor, action, target, details)
         VALUES ($1,$2,'QUOTATION_AWARDED',$3,$4)`,
        [
          genId('LOG'),
          actorUser ? `${actorUser.name} (${actorUser.email})` : rfq.buyer_name,
          orderNum,
          `Awarded ${quote.id} (${quote.seller_name}) for ${rfq.id} -> generated ${orderNum}`,
        ]
      );

      return {
        quote: toQuotation(updQuote.rows[0]),
        order: toOrder(ordRes.rows[0]),
      };
    });

    return resObj;
  },

  async updateQuotationStatus(id, status, actor) {
    const res = await pgEngine.query(
      'UPDATE quotations SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (res.rows.length === 0) return null;
    const q = toQuotation(res.rows[0]);
    await this.addAuditLog(actor, 'QUOTATION_STATUS', id, `${q.sellerName} bid -> ${status}`);
    return q;
  },

  // ================= ORDERS =================
  async getOrders(viewer = null) {
    let sql = 'SELECT * FROM orders';
    const params = [];

    if (viewer?.role === 'buyer') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      sql += ' WHERE buyer_id = $1 OR LOWER(buyer_name) = LOWER($2) OR LOWER(buyer_name) = LOWER($3)';
    } else if (viewer?.role === 'seller') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      sql += ' WHERE seller_id = $1 OR LOWER(seller_name) = LOWER($2) OR LOWER(seller_name) = LOWER($3)';
    }

    sql += ' ORDER BY placed_at DESC';
    const res = await pgEngine.query(sql, params);
    return res.rows.map(toOrder);
  },

  async getOrderById(id, viewer = null) {
    const res = await pgEngine.query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [id]);
    if (res.rows.length === 0) return null;
    const order = toOrder(res.rows[0]);

    if (viewer && viewer.role !== 'admin') {
      const isBuyer = matchesActor(order.buyerId, order.buyerName, viewer);
      const isSeller = matchesActor(order.sellerId, order.sellerName, viewer);
      if (!isBuyer && !isSeller) {
        const err = new Error('Forbidden: You do not have access to this purchase order');
        err.status = 403;
        throw err;
      }
    }
    return order;
  },

  async createOrders(payload, actorUser = null) {
    const settings = await this.getSettings();
    if (settings.maintenanceMode) {
      const err = new Error('Platform is currently in maintenance mode. Checkout is temporarily disabled.');
      err.status = 503;
      throw err;
    }

    const items = Array.isArray(payload.items) && payload.items.length > 0
      ? payload.items
      : [
          {
            materialId: payload.materialId || null,
            materialTitle: payload.materialTitle,
            sellerId: payload.sellerId || null,
            sellerName: payload.sellerName,
            quantity: Number(payload.quantity),
            unit: payload.unit || 'kg',
            unitPrice: Number(payload.unitPrice || 0),
          },
        ];

    const buyerId = actorUser?.id || payload.buyerId || null;
    const buyerName = actorUser?.company || actorUser?.name || payload.buyerName || 'Enterprise Buyer';
    const deliveryAddress = payload.deliveryAddress || actorUser?.location || 'Registered Plant Warehouse, India';
    const gstRate = (settings.gstRatePercent ?? 18) / 100;
    const paymentStatus = settings.escrowEnabled ? 'Payment Verified (Escrow)' : 'Direct Invoice Issued';

    const createdOrders = await pgEngine.withTransaction(async (tx) => {
      const ordersOut = [];

      for (const item of items) {
        const qty = Number(item.quantity);
        if (!qty || qty <= 0) {
          const err = new Error('Order quantity must be greater than zero');
          err.status = 400;
          throw err;
        }

        let materialTitle = item.materialTitle;
        let sellerId = item.sellerId || null;
        let sellerName = item.sellerName;
        let unit = item.unit || 'kg';
        let unitPrice = Number(item.unitPrice || 0);
        let materialId = item.materialId || null;

        if (materialId) {
          const matRes = await tx.query('SELECT * FROM materials WHERE id = $1 FOR UPDATE', [materialId]);
          if (matRes.rows.length === 0) {
            const err = new Error(`Material ${materialId} was not found`);
            err.status = 404;
            throw err;
          }
          const mat = matRes.rows[0];
          if (mat.status !== 'Published') {
            const err = new Error(`Material "${mat.title}" is currently ${mat.status} and cannot be ordered`);
            err.status = 400;
            throw err;
          }
          if (qty < Number(mat.moq)) {
            const err = new Error(`Minimum order quantity for "${mat.title}" is ${mat.moq} ${mat.unit}`);
            err.status = 400;
            throw err;
          }
          if (Number(mat.stock) < qty) {
            const err = new Error(`Insufficient stock for "${mat.title}". Available: ${mat.stock} ${mat.unit}`);
            err.status = 409;
            throw err;
          }

          await tx.query('UPDATE materials SET stock = stock - $1, updated_at = NOW() WHERE id = $2', [
            qty,
            materialId,
          ]);

          materialTitle = mat.title;
          sellerId = mat.seller_id;
          sellerName = mat.seller_name;
          unit = mat.unit;
          unitPrice = Number(mat.price);
        }

        const subtotal = qty * unitPrice;
        const gstAmount = Math.round(subtotal * gstRate);
        const freightAmount = Number(payload.freightAmount ?? 12500);
        const totalAmount = subtotal + gstAmount + freightAmount;

        const orderNum = `ORD-${Math.floor(2100 + Math.random() * 899)}${Math.floor(10 + Math.random() * 89)}`;
        const expectedDelivery = new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0];
        const nowStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const trackingSteps = [
          { label: 'Order Placed', date: nowStr, completed: true },
          { label: 'Confirmed & QC', date: 'Awaiting seller confirmation', completed: false },
          { label: 'Dispatched', date: 'Pending', completed: false },
          { label: 'Delivered', date: 'Pending', completed: false },
        ];

        const ins = await tx.query(
          `INSERT INTO orders
           (id, order_number, material_id, material_title, seller_id, seller_name, buyer_id, buyer_name, quantity, unit, unit_price, gst_amount, freight_amount, total_amount, currency, status, expected_delivery, delivery_address, payment_status, tracking_steps)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'INR','Processing',$15,$16,$17,$18::jsonb)
           RETURNING *`,
          [
            orderNum,
            orderNum,
            materialId,
            materialTitle,
            sellerId,
            sellerName,
            buyerId,
            buyerName,
            qty,
            unit,
            unitPrice,
            gstAmount,
            freightAmount,
            totalAmount,
            expectedDelivery,
            deliveryAddress,
            paymentStatus,
            JSON.stringify(trackingSteps),
          ]
        );
        ordersOut.push(toOrder(ins.rows[0]));
      }

      await tx.query(
        `INSERT INTO audit_logs (id, actor, action, target, details)
         VALUES ($1,$2,'ORDER_CREATED',$3,$4)`,
        [
          genId('LOG'),
          actorUser ? `${actorUser.name} (${actorUser.email})` : buyerName,
          ordersOut.map((o) => o.orderNumber).join(', '),
          `Created ${ordersOut.length} purchase order(s) totaling ₹${ordersOut
            .reduce((s, o) => s + o.totalAmount, 0)
            .toLocaleString('en-IN')}`,
        ]
      );

      return ordersOut;
    });

    return createdOrders;
  },

  async advanceOrderStatus(id, { carrier, trackingNumber } = {}, actorUser = null) {
    const res = await pgEngine.query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [id]);
    if (res.rows.length === 0) return null;
    const order = res.rows[0];
    const steps = typeof order.tracking_steps === 'string' ? JSON.parse(order.tracking_steps) : [...(order.tracking_steps || [])];

    const isAdmin = actorUser?.role === 'admin';
    const isSeller = actorUser && matchesActor(order.seller_id, order.seller_name, actorUser);
    const isBuyer = actorUser && matchesActor(order.buyer_id, order.buyer_name, actorUser);

    if (actorUser && !isAdmin && !isSeller && !isBuyer) {
      const err = new Error('Forbidden: You are not a party to this order');
      err.status = 403;
      throw err;
    }

    const nowDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    let nextStatus = order.status;
    let nextPaymentStatus = order.payment_status;
    let nextCarrier = carrier || order.carrier;
    let nextTracking = trackingNumber || order.tracking_number;

    if (order.status === 'Processing') {
      if (actorUser && !isAdmin && !isSeller) {
        const err = new Error('Only the supplying seller can confirm and start production/QC on this order');
        err.status = 403;
        throw err;
      }
      nextStatus = 'Confirmed';
      if (steps[1]) {
        steps[1].completed = true;
        steps[1].date = nowDate;
      }
    } else if (order.status === 'Confirmed') {
      if (actorUser && !isAdmin && !isSeller) {
        const err = new Error('Only the supplying seller can mark this order as Dispatched');
        err.status = 403;
        throw err;
      }
      nextStatus = 'Dispatched';
      nextCarrier = nextCarrier || 'TradeLink Verified Freight';
      nextTracking = nextTracking || `TL-${Date.now().toString().slice(-6)}`;
      if (steps[2]) {
        steps[2].completed = true;
        steps[2].date = `${nowDate} · ${nextCarrier} (${nextTracking})`;
      }
    } else if (order.status === 'Dispatched') {
      if (actorUser && !isAdmin && !isBuyer) {
        const err = new Error('Only the procuring buyer can confirm physical delivery & release escrow');
        err.status = 403;
        throw err;
      }
      nextStatus = 'Delivered';
      nextPaymentStatus = 'Settled (Escrow Released)';
      if (steps[3]) {
        steps[3].completed = true;
        steps[3].date = nowDate;
      }
    } else {
      const err = new Error(`Order ${order.order_number} is in "${order.status}" state and cannot advance further`);
      err.status = 400;
      throw err;
    }

    const upd = await pgEngine.query(
      `UPDATE orders
       SET status=$1, payment_status=$2, carrier=$3, tracking_number=$4, tracking_steps=$5::jsonb
       WHERE id=$6
       RETURNING *`,
      [nextStatus, nextPaymentStatus, nextCarrier, nextTracking, JSON.stringify(steps), order.id]
    );

    await this.addAuditLog(
      actorUser ? `${actorUser.name} (${actorUser.email})` : 'Workflow',
      'ORDER_ADVANCED',
      order.order_number,
      `${order.status} -> ${nextStatus}`
    );
    return toOrder(upd.rows[0]);
  },

  async disputeOrder(id, reason, actorUser) {
    const res = await pgEngine.query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [id]);
    if (res.rows.length === 0) return null;
    const order = res.rows[0];

    const isAdmin = actorUser?.role === 'admin';
    const isSeller = actorUser && matchesActor(order.seller_id, order.seller_name, actorUser);
    const isBuyer = actorUser && matchesActor(order.buyer_id, order.buyer_name, actorUser);
    if (!isAdmin && !isSeller && !isBuyer) {
      const err = new Error('Forbidden: You cannot raise a dispute on another party\'s order');
      err.status = 403;
      throw err;
    }

    const cleanReason = (reason || 'Quality or delivery timeline discrepancy reported').trim();

    const updated = await pgEngine.withTransaction(async (tx) => {
      const upd = await tx.query(
        `UPDATE orders
         SET status='Disputed', payment_status='On Hold (Dispute Audit)', dispute_reason=$1
         WHERE id=$2
         RETURNING *`,
        [cleanReason, order.id]
      );

      await tx.query(
        `INSERT INTO moderation_queue (id, type, entity, seller, target_id, reason, status)
         VALUES ($1, 'Report', $2, $3, $4, $5, 'Investigating')`,
        [
          genId('MOD'),
          `Order Dispute on ${order.order_number} (${order.material_title})`,
          order.seller_name,
          order.id,
          `${actorUser?.name || 'User'}: ${cleanReason}`,
        ]
      );

      await tx.query(
        `INSERT INTO audit_logs (id, actor, action, target, details)
         VALUES ($1,$2,'ORDER_DISPUTED',$3,$4)`,
        [
          genId('LOG'),
          `${actorUser?.name || 'User'} (${actorUser?.email || ''})`,
          order.order_number,
          cleanReason,
        ]
      );

      return upd.rows[0];
    });

    return toOrder(updated);
  },

  async updateOrder(id, updates, actor) {
    const res = await pgEngine.query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [id]);
    if (res.rows.length === 0) return null;
    const order = res.rows[0];
    const steps = typeof order.tracking_steps === 'string' ? JSON.parse(order.tracking_steps) : [...(order.tracking_steps || [])];

    const nextStatus = updates.status ?? order.status;
    if (updates.status !== undefined && Array.isArray(steps)) {
      const nowStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (updates.status === 'Processing') {
        steps.forEach((s, i) => {
          s.completed = i < 1;
        });
      } else if (updates.status === 'Confirmed') {
        steps.forEach((s, i) => {
          s.completed = i < 2;
        });
        if (steps[1]) steps[1].date = nowStr;
      } else if (updates.status === 'Dispatched') {
        steps.forEach((s, i) => {
          s.completed = i < 3;
        });
        if (steps[2]) steps[2].date = nowStr;
      } else if (updates.status === 'Delivered') {
        steps.forEach((s) => {
          s.completed = true;
        });
        if (steps[3]) steps[3].date = nowStr;
      }
    }

    const nextPayment = updates.paymentStatus ?? order.payment_status;
    const nextExpected = updates.expectedDelivery ?? order.expected_delivery;

    const upd = await pgEngine.query(
      `UPDATE orders SET status=$1, payment_status=$2, expected_delivery=$3, tracking_steps=$4::jsonb WHERE id=$5 RETURNING *`,
      [nextStatus, nextPayment, nextExpected, JSON.stringify(steps), order.id]
    );

    await this.addAuditLog(actor, 'ORDER_UPDATED', order.id, `Status=${nextStatus}, Payment=${nextPayment}`);
    return toOrder(upd.rows[0]);
  },

  // ================= MESSAGES =================
  async getMessages(threadId = null, viewer = null) {
    const params = [];
    const conditions = [];

    if (threadId) {
      params.push(threadId);
      conditions.push(`thread_id = $${params.length}`);
    }
    if (viewer && viewer.role !== 'admin') {
      params.push(viewer.id, viewer.name, viewer.company || viewer.name);
      const i = params.length;
      conditions.push(`(
        sender_id = $${i - 2}
        OR LOWER(sender) IN (LOWER($${i - 1}), LOWER($${i}))
        OR LOWER(recipient) IN (LOWER($${i - 1}), LOWER($${i}))
      )`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await pgEngine.query(`SELECT * FROM messages ${where} ORDER BY timestamp ASC`, params);
    return res.rows.map(toMessage);
  },

  async getMessageThreads(viewer = null) {
    const msgs = await this.getMessages(null, viewer);
    const map = new Map();
    for (const m of msgs) {
      if (!map.has(m.threadId)) {
        map.set(m.threadId, {
          threadId: m.threadId,
          threadTitle: m.threadTitle,
          lastMessage: m.text,
          lastTimestamp: m.timestamp,
          rfqRef: m.rfqRef,
          materialRef: m.materialRef,
          participants: Array.from(new Set([m.sender, m.recipient].filter((p) => p && p !== 'System'))),
        });
      } else {
        const item = map.get(m.threadId);
        item.lastMessage = m.text;
        item.lastTimestamp = m.timestamp;
        for (const p of [m.sender, m.recipient]) {
          if (p && p !== 'System' && !item.participants.includes(p)) {
            item.participants.push(p);
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => new Date(b.lastTimestamp) - new Date(a.lastTimestamp));
  },

  async addMessage(msg, actorUser = null) {
    const id = genId('MSG');
    const senderId = actorUser?.id || msg.senderId || null;
    const sender = actorUser ? actorUser.company || actorUser.name : msg.sender || 'User';
    const senderRole = actorUser ? actorUser.role : msg.senderRole || 'buyer';
    const recipient = msg.recipient || 'TradeLink Counterparty';
    const threadId = msg.threadId;
    const threadTitle = msg.threadTitle || `${sender} — ${recipient}`;

    const res = await pgEngine.query(
      `INSERT INTO messages (id, thread_id, thread_title, sender_id, sender, sender_role, recipient, rfq_ref, material_ref, text, timestamp)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
       RETURNING *`,
      [
        id,
        threadId,
        threadTitle,
        senderId,
        sender,
        senderRole,
        recipient,
        msg.rfqRef || null,
        msg.materialRef || null,
        msg.text.trim(),
      ]
    );
    return toMessage(res.rows[0]);
  },

  async deleteMessage(id, actor) {
    const existing = await pgEngine.query('SELECT * FROM messages WHERE id = $1', [id]);
    if (existing.rows.length === 0) return false;
    const msg = existing.rows[0];
    await pgEngine.query('DELETE FROM messages WHERE id = $1', [id]);
    await this.addAuditLog(actor, 'MESSAGE_MODERATED', id, `Removed message in thread ${msg.thread_id}`);
    return true;
  },

  // ================= SELLER FEEDBACKS =================
  async getFeedbacks(filters = {}, user = null) {
    const clauses = [];
    const params = [];

    if (filters.sellerId) {
      params.push(filters.sellerId);
      clauses.push(`seller_id = $${params.length}`);
    }
    if (filters.sellerName) {
      params.push(filters.sellerName);
      clauses.push(`LOWER(seller_name) = LOWER($${params.length})`);
    }
    if (filters.orderId) {
      params.push(filters.orderId);
      clauses.push(`(order_id = $${params.length} OR order_number = $${params.length})`);
    }
    if (filters.mine && user) {
      const candidateNames = [user.company, user.name].filter(Boolean);
      params.push(user.id);
      const idIdx = params.length;
      if (candidateNames.length > 0) {
        params.push(candidateNames.map((n) => n.toLowerCase()));
        clauses.push(`(buyer_id = $${idIdx} OR LOWER(buyer_name) = ANY($${params.length}))`);
      } else {
        clauses.push(`buyer_id = $${idIdx}`);
      }
    } else if (!filters.includeFlagged) {
      clauses.push(`status != 'Flagged'`);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await pgEngine.query(`SELECT * FROM seller_feedbacks ${whereSql} ORDER BY created_at DESC`, params);
    return res.rows.map(toFeedback);
  },

  async getSellerFeedbackSummaries() {
    const res = await pgEngine.query(`
      SELECT
        seller_name,
        MAX(seller_id) AS seller_id,
        COUNT(*)::int AS review_count,
        COUNT(*) FILTER (WHERE status = 'Approved')::int AS approved_count,
        ROUND(AVG(rating)::numeric, 2) AS avg_rating,
        MAX(created_at) AS latest_at
      FROM seller_feedbacks
      WHERE status != 'Flagged'
      GROUP BY seller_name
      ORDER BY avg_rating DESC, review_count DESC, seller_name ASC
    `);
    return res.rows.map((row) => ({
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      reviewCount: Number(row.review_count || 0),
      approvedCount: Number(row.approved_count || 0),
      avgRating: Number(row.avg_rating || 0),
      latestAt: isoTimestamp(row.latest_at),
    }));
  },

  async createFeedback(data, user) {
    const rating = Math.round(Number(data.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      const err = new Error('Rating must be an integer between 1 and 5');
      err.status = 400;
      throw err;
    }

    const comment = (data.comment || '').trim();
    if (comment.length < 3) {
      const err = new Error('Please provide a meaningful feedback comment (at least 3 characters)');
      err.status = 400;
      throw err;
    }

    const ordRes = await pgEngine.query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [data.orderId]);
    if (ordRes.rows.length === 0) {
      const err = new Error('Order not found');
      err.status = 404;
      throw err;
    }
    const order = ordRes.rows[0];

    if (user.role !== 'admin' && !matchesActor(order.buyer_id, order.buyer_name, user)) {
      const err = new Error('You can only leave feedback for your own completed purchases');
      err.status = 403;
      throw err;
    }

    if (order.status !== 'Delivered') {
      const err = new Error('Seller feedback can only be submitted once the purchase is Delivered');
      err.status = 400;
      throw err;
    }

    const existing = await pgEngine.query('SELECT id FROM seller_feedbacks WHERE order_id = $1', [order.id]);
    if (existing.rows.length > 0) {
      const err = new Error('Feedback has already been submitted for this purchase');
      err.status = 409;
      throw err;
    }

    const id = genId('FB');
    const tags = Array.isArray(data.tags) ? data.tags.slice(0, 6).map((t) => String(t).trim()).filter(Boolean) : [];
    const title = (data.title || '').trim() || `Purchase Review for ${order.order_number}`;

    const res = await pgEngine.query(
      `INSERT INTO seller_feedbacks (id, order_id, order_number, material_id, material_title, buyer_id, buyer_name, seller_id, seller_name, rating, title, comment, tags, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,'Pending Review')
       RETURNING *`,
      [
        id,
        order.id,
        order.order_number,
        order.material_id,
        order.material_title,
        order.buyer_id || user.id,
        order.buyer_name || user.company || user.name,
        order.seller_id,
        order.seller_name,
        rating,
        title,
        comment,
        JSON.stringify(tags),
      ]
    );

    if (order.material_id) {
      await pgEngine.query(
        `UPDATE materials m
         SET reviews_count = COALESCE(sub.cnt, m.reviews_count),
             rating = COALESCE(sub.avg_r, m.rating),
             updated_at = NOW()
         FROM (
           SELECT COUNT(*)::int AS cnt, ROUND(AVG(rating)::numeric, 2) AS avg_r
           FROM seller_feedbacks
           WHERE material_id = $1 AND status != 'Flagged'
         ) sub
         WHERE m.id = $1`,
        [order.material_id]
      );
    }

    await this.addAuditLog(
      `${user.name} (${user.email})`,
      'FEEDBACK_SUBMITTED',
      `${order.seller_name} (${order.order_number})`,
      `Rated ${rating}/5 stars: ${title}`
    );

    return toFeedback(res.rows[0]);
  },

  async reviewFeedback(id, updates, actor = 'Anvi (anvi@admin.in)') {
    const existingRes = await pgEngine.query('SELECT * FROM seller_feedbacks WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return null;
    const existing = existingRes.rows[0];

    const nextStatus = updates.status || existing.status;
    if (!['Pending Review', 'Approved', 'Flagged'].includes(nextStatus)) {
      const err = new Error('Invalid feedback status. Use Pending Review, Approved, or Flagged.');
      err.status = 400;
      throw err;
    }

    const nextNote = updates.adminNote !== undefined ? updates.adminNote : existing.admin_note;

    const res = await pgEngine.query(
      `UPDATE seller_feedbacks
       SET status = $1, admin_note = $2, reviewed_by = $3, reviewed_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [nextStatus, nextNote, actor, id]
    );

    if (existing.material_id) {
      await pgEngine.query(
        `UPDATE materials m
         SET reviews_count = COALESCE(NULLIF(sub.cnt, 0), m.reviews_count),
             rating = COALESCE(sub.avg_r, m.rating),
             updated_at = NOW()
         FROM (
           SELECT COUNT(*)::int AS cnt, ROUND(AVG(rating)::numeric, 2) AS avg_r
           FROM seller_feedbacks
           WHERE material_id = $1 AND status != 'Flagged'
         ) sub
         WHERE m.id = $1`,
        [existing.material_id]
      );
    }

    await this.addAuditLog(
      actor,
      nextStatus === 'Approved' ? 'FEEDBACK_APPROVED' : nextStatus === 'Flagged' ? 'FEEDBACK_FLAGGED' : 'FEEDBACK_REVIEWED',
      `${existing.seller_name} (${existing.order_number})`,
      `${nextStatus}${nextNote ? ` — ${nextNote}` : ''}`
    );

    return toFeedback(res.rows[0]);
  },

  async deleteFeedback(id, actor = 'Anvi (anvi@admin.in)') {
    const res = await pgEngine.query('DELETE FROM seller_feedbacks WHERE id = $1 RETURNING *', [id]);
    if (res.rows.length === 0) return false;
    const removed = res.rows[0];
    await this.addAuditLog(actor, 'FEEDBACK_DELETED', `${removed.seller_name} (${removed.order_number})`, `Removed feedback ${id}`);
    return true;
  },

  // ================= MODERATION =================
  async getModerationQueue() {
    const res = await pgEngine.query('SELECT * FROM moderation_queue ORDER BY created_at DESC');
    return res.rows.map(toModeration);
  },

  async addModerationItem(item, actor) {
    const id = genId('MOD');
    const res = await pgEngine.query(
      `INSERT INTO moderation_queue (id, type, entity, seller, target_id, reason, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        id,
        item.type || 'Report',
        item.entity,
        item.seller || 'Platform Audit',
        item.targetId || null,
        item.reason || 'Admin compliance review',
        item.status || 'Pending',
      ]
    );
    const created = toModeration(res.rows[0]);
    await this.addAuditLog(actor, 'MODERATION_CREATED', created.id, `${created.type}: ${created.entity}`);
    return created;
  },

  async updateModerationItem(id, status, actor = 'Anvi (anvi@admin.in)') {
    const existing = await pgEngine.query('SELECT * FROM moderation_queue WHERE id = $1', [id]);
    if (existing.rows.length === 0) return null;
    const item = existing.rows[0];

    const updated = await pgEngine.withTransaction(async (tx) => {
      const upd = await tx.query('UPDATE moderation_queue SET status = $1 WHERE id = $2 RETURNING *', [status, id]);

      if (item.type === 'Listing') {
        const nextMatStatus = status === 'Approved' ? 'Published' : status === 'Rejected' ? 'Suspended' : null;
        if (nextMatStatus) {
          if (item.target_id) {
            await tx.query('UPDATE materials SET status = $1, updated_at = NOW() WHERE id = $2', [
              nextMatStatus,
              item.target_id,
            ]);
          } else {
            await tx.query('UPDATE materials SET status = $1, updated_at = NOW() WHERE title ILIKE $2', [
              nextMatStatus,
              `%${item.entity}%`,
            ]);
          }
        }
      } else if (item.type === 'Business') {
        if (status === 'Approved' || status === 'Rejected') {
          const verifiedFlag = status === 'Approved';
          if (item.target_id) {
            await tx.query('UPDATE users SET verified = $1 WHERE id = $2', [verifiedFlag, item.target_id]);
            await tx.query('UPDATE materials SET seller_verified = $1 WHERE seller_id = $2', [
              verifiedFlag,
              item.target_id,
            ]);
          } else {
            await tx.query(
              'UPDATE users SET verified = $1 WHERE LOWER(name) = LOWER($2) OR LOWER(company) = LOWER($3)',
              [verifiedFlag, item.seller, item.entity]
            );
          }
        }
      } else if (item.type === 'Report' && item.target_id && item.target_id.startsWith('ORD-')) {
        if (status === 'Approved') {
          await tx.query(
            `UPDATE orders SET status = 'Confirmed', payment_status = 'Payment Verified (Escrow)' WHERE id = $1 AND status = 'Disputed'`,
            [item.target_id]
          );
        }
      }

      return upd.rows[0];
    });

    await this.addAuditLog(actor, 'MODERATION_UPDATED', id, `${item.type} "${item.entity}" -> ${status}`);
    return toModeration(updated);
  },

  // ================= STATS & OVERVIEW =================
  async getStats() {
    const [uCnt, mCnt, rCnt, qCnt, oAgg, vSel] = await Promise.all([
      pgEngine.query('SELECT COUNT(*)::int AS cnt FROM users'),
      pgEngine.query("SELECT COUNT(*)::int AS cnt FROM materials WHERE status = 'Published'"),
      pgEngine.query("SELECT COUNT(*)::int AS cnt FROM rfqs WHERE status IN ('Receiving responses', 'Under review')"),
      pgEngine.query('SELECT COUNT(*)::int AS cnt FROM quotations'),
      pgEngine.query('SELECT COUNT(*)::int AS cnt, COALESCE(SUM(total_amount), 0) AS vol FROM orders'),
      pgEngine.query("SELECT COUNT(DISTINCT seller_name)::int AS cnt FROM materials WHERE seller_verified = TRUE"),
    ]);

    const openDisputesRes = await pgEngine.query(
      "SELECT COUNT(*)::int AS cnt FROM moderation_queue WHERE status NOT IN ('Approved', 'Rejected')"
    );

    const totalRfqsRes = await pgEngine.query('SELECT COUNT(*)::int AS cnt FROM rfqs');
    const totalRfqs = totalRfqsRes.rows[0].cnt || 1;
    const totalQuotes = qCnt.rows[0].cnt;
    const respRate = `${Math.min(99, Math.round((totalQuotes / totalRfqs) * 45 + 35))}%`;

    return {
      totalUsers: uCnt.rows[0].cnt,
      verifiedSellers: vSel.rows[0].cnt,
      activeListings: mCnt.rows[0].cnt,
      openDisputes: openDisputesRes.rows[0].cnt,
      quotationResponseRate: respRate,
      activeRfqs: rCnt.rows[0].cnt,
      totalQuotations: totalQuotes,
      totalOrders: oAgg.rows[0].cnt,
      totalVolume: Number(oAgg.rows[0].vol || 0),
      rfqVolumeChart: [
        { month: 'May', volume: 38 },
        { month: 'Jun', volume: 52 },
        { month: 'Jul', volume: 68 },
        { month: 'Aug', volume: 84 },
        { month: 'Sep', volume: 92 },
        { month: 'Oct', volume: 100 + totalRfqs * 4 },
      ],
    };
  },

  async getAdminOverview() {
    const [
      usersAgg,
      matAgg,
      rfqAgg,
      qCount,
      ordAgg,
      msgCount,
      modPending,
      fbAgg,
      auditCount,
      catRes,
      recentLogs,
      settings,
      pgCfg,
    ] = await Promise.all([
      pgEngine.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE role = 'buyer')::int AS buyers,
          COUNT(*) FILTER (WHERE role = 'seller')::int AS sellers,
          COUNT(*) FILTER (WHERE role = 'admin')::int AS admins,
          COUNT(*) FILTER (WHERE verified = TRUE)::int AS verified,
          COUNT(*) FILTER (WHERE suspended = TRUE)::int AS suspended
        FROM users
      `),
      pgEngine.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'Published')::int AS published,
          COUNT(*) FILTER (WHERE status != 'Published')::int AS pending
        FROM materials
      `),
      pgEngine.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status NOT IN ('Awarded', 'Closed'))::int AS active,
          COUNT(*) FILTER (WHERE status = 'Awarded')::int AS awarded
        FROM rfqs
      `),
      pgEngine.query('SELECT COUNT(*)::int AS cnt FROM quotations'),
      pgEngine.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'Delivered')::int AS delivered,
          COALESCE(SUM(total_amount), 0) AS volume
        FROM orders
      `),
      pgEngine.query('SELECT COUNT(*)::int AS cnt FROM messages'),
      pgEngine.query("SELECT COUNT(*)::int AS cnt FROM moderation_queue WHERE status NOT IN ('Approved', 'Rejected')"),
      pgEngine.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'Pending Review')::int AS pending
        FROM seller_feedbacks
      `),
      pgEngine.query('SELECT COUNT(*)::int AS cnt FROM audit_logs'),
      pgEngine.query('SELECT category, COUNT(*)::int AS count FROM materials GROUP BY category ORDER BY count DESC'),
      pgEngine.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 6'),
      this.getSettings(),
      this.getPostgresConfig(),
    ]);

    const u = usersAgg.rows[0];
    const m = matAgg.rows[0];
    const r = rfqAgg.rows[0];
    const o = ordAgg.rows[0];
    const totalRevenue = Number(o.volume || 0);
    const engineInfo = pgEngine.getEngineInfo();

    return {
      counts: {
        users: u.total,
        buyers: u.buyers,
        sellers: u.sellers,
        admins: u.admins,
        verifiedUsers: u.verified,
        suspendedUsers: u.suspended,
        materials: m.total,
        publishedMaterials: m.published,
        pendingMaterials: m.pending,
        rfqs: r.total,
        activeRfqs: r.active,
        awardedRfqs: r.awarded,
        quotations: qCount.rows[0].cnt,
        orders: o.total,
        deliveredOrders: o.delivered,
        pendingModeration: modPending.rows[0].cnt,
        feedbacks: fbAgg.rows[0].total,
        pendingFeedbacks: fbAgg.rows[0].pending,
        messages: msgCount.rows[0].cnt,
        auditLogs: auditCount.rows[0].cnt,
      },
      financials: {
        totalOrderVolume: totalRevenue,
        estimatedPlatformFee: Math.round(totalRevenue * ((settings.platformFeePercent || 1.5) / 100)),
        currency: settings.defaultCurrency || 'INR',
      },
      categoryBreakdown: catRes.rows.map((row) => ({ category: row.category, count: row.count })),
      recentAuditLogs: recentLogs.rows.map(toAuditLog),
      databaseEngine: {
        ...engineInfo,
        ...pgCfg,
      },
    };
  },

  // ================= POSTGRESQL ADMIN CONSOLE =================
  async getDatabaseInfo() {
    const engineInfo = pgEngine.getEngineInfo();
    const tables = await this.getPostgresTables();
    const recordCounts = {};
    for (const t of tables) recordCounts[t.table] = t.rowCount;
    return {
      ...engineInfo,
      recordCounts,
      lastModified: new Date().toISOString(),
    };
  },

  async getPostgresTables() {
    const results = await Promise.all(
      Object.entries(TABLE_CATALOG).map(async ([tableName, meta]) => {
        const res = await pgEngine.query(`SELECT COUNT(*)::int AS cnt FROM ${tableName}`);
        return {
          table: tableName,
          rowCount: res.rows[0].cnt,
          columns: meta.columns,
        };
      })
    );
    return results;
  },

  async getPostgresTableRows(tableName) {
    const meta = TABLE_CATALOG[tableName];
    if (!meta) return null;
    const res = await pgEngine.query(`SELECT * FROM ${tableName} ORDER BY ${meta.orderBy}`);

    let rows;
    if (tableName === 'users') rows = res.rows.map((r) => toUser(r, false));
    else if (tableName === 'materials') rows = res.rows.map(toMaterial);
    else if (tableName === 'rfqs') rows = res.rows.map(toRfq);
    else if (tableName === 'quotations') rows = res.rows.map(toQuotation);
    else if (tableName === 'orders') rows = res.rows.map(toOrder);
    else if (tableName === 'messages') rows = res.rows.map(toMessage);
    else if (tableName === 'moderation_queue') rows = res.rows.map(toModeration);
    else if (tableName === 'seller_feedbacks') rows = res.rows.map(toFeedback);
    else if (tableName === 'audit_logs') rows = res.rows.map(toAuditLog);
    else if (tableName === 'platform_settings') {
      rows = res.rows.map((r) => ({
        key: r.key,
        value: typeof r.value === 'string' ? r.value : JSON.stringify(r.value),
        updatedAt: isoTimestamp(r.updated_at),
      }));
    } else rows = res.rows;

    return {
      table: tableName,
      columns: meta.columns,
      rows,
    };
  },

  async deletePostgresRow(tableName, id, actor) {
    if (!TABLE_CATALOG[tableName] || TABLE_CATALOG[tableName].isKv) return false;
    if (tableName === 'users') return this.deleteUser(id, actor);
    if (tableName === 'rfqs') return this.deleteRfq(id, actor);
    if (tableName === 'messages') return this.deleteMessage(id, actor);
    if (tableName === 'materials') {
      const ok = await this.deleteMaterial(id);
      if (ok) await this.addAuditLog(actor, 'PG_ROW_DELETE', `${tableName}:${id}`, 'Deleted row from PostgreSQL table view');
      return ok;
    }

    const res = await pgEngine.query(`DELETE FROM ${tableName} WHERE id = $1 RETURNING id`, [id]);
    if (res.rows.length === 0) return false;
    await this.addAuditLog(actor, 'PG_ROW_DELETE', `${tableName}:${id}`, `Deleted row from ${tableName}`);
    return true;
  },

  async executeSafeSql(sqlText, actor) {
    const start = Date.now();
    const raw = (sqlText || '').trim().replace(/;+\s*$/, '');
    if (!raw) {
      const err = new Error('SQL query cannot be empty');
      err.status = 400;
      throw err;
    }

    // Block multi-statement queries to prevent stacked SQL injection
    const strippedStrings = raw.replace(/'(?:''|[^'])*'/g, "''");
    if (strippedStrings.includes(';')) {
      const err = new Error('Multiple SQL statements in a single request are not permitted');
      err.status = 400;
      throw err;
    }

    const upper = raw.toUpperCase();
    if (upper === '\\DT' || upper === 'SHOW TABLES') {
      const tables = await this.getPostgresTables();
      return {
        command: 'SHOW TABLES',
        rowCount: tables.length,
        durationMs: Date.now() - start,
        columns: ['table', 'rowCount', 'columns'],
        rows: tables.map((t) => ({
          table: t.table,
          rowCount: t.rowCount,
          columns: t.columns.join(', '),
        })),
      };
    }

    if (!/^(SELECT|WITH|EXPLAIN)\s+/i.test(raw)) {
      const err = new Error('Only read-only SELECT, WITH, EXPLAIN, SHOW TABLES, or \\dt queries are allowed in the Admin SQL Runner');
      err.status = 400;
      throw err;
    }

    // Also block mutating keywords inside CTEs / subqueries
    if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|COPY|CALL|DO)\b/i.test(strippedStrings)) {
      const err = new Error('Write or DDL statements are forbidden in the read-only Admin SQL Runner');
      err.status = 400;
      throw err;
    }

    const preparedSql = rewriteCamelColumnsInSql(raw);

    const res = await pgEngine.withTransaction(async (tx) => {
      await tx.query('SET TRANSACTION READ ONLY');
      return tx.query(preparedSql);
    });

    // Redact password hashes if someone queries `SELECT * FROM users`
    const sanitizedRows = (res.rows || []).map((row) => {
      if (Object.prototype.hasOwnProperty.call(row, 'password')) {
        const { password: _, ...rest } = row;
        return rest;
      }
      return row;
    });

    const columns =
      sanitizedRows.length > 0
        ? Object.keys(sanitizedRows[0])
        : (res.fields || []).map((f) => f.name).filter((n) => n !== 'password');

    await this.addAuditLog(actor, 'SQL_QUERY', 'postgresql', raw.slice(0, 140));

    return {
      command: upper.startsWith('EXPLAIN') ? 'EXPLAIN' : 'SELECT',
      rowCount: sanitizedRows.length,
      durationMs: Date.now() - start,
      columns,
      rows: sanitizedRows,
    };
  },

  getSchemaSql() {
    return fs.readFileSync(SCHEMA_PATH, 'utf-8');
  },
};
