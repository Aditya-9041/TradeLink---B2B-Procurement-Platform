import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.DB_DRIVER = 'pglite';
process.env.DATABASE_URL = '';
process.env.PG_DATA_DIR = 'memory://';
process.env.JWT_SECRET = 'test-secret-key-for-tradelink';

const { createApp } = await import('../index.js');
const { repo } = await import('../db/repository.js');
const { pgEngine } = await import('../db/engine.js');

let server;
let baseUrl;

async function apiFetch(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(body ? { 'Content-Type': 'application/json' } : {}),
  };
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

before(async () => {
  await repo.init();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pgEngine.close();
});

test('Health and PostgreSQL readiness probes respond healthy', async () => {
  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'healthy');

  const ready = await apiFetch('/api/ready');
  assert.equal(ready.status, 200);
  assert.equal(ready.data.ready, true);
});

test('Authentication, bcrypt verification, and RBAC enforcement', async () => {
  // Reject admin self-registration
  const badReg = await apiFetch('/api/auth/register', {
    method: 'POST',
    body: { email: 'hacker@evil.com', password: 'password123', role: 'admin', name: 'Evil' },
  });
  assert.equal(badReg.status, 403);

  // Wrong password returns 401
  const badLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'buyer@apexcorp.in', password: 'wrongpassword' },
  });
  assert.equal(badLogin.status, 401);

  // Valid buyer & admin login return JWT
  const buyerLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: 'buyer@apexcorp.in', password: 'password123' },
  });
  assert.equal(buyerLogin.status, 200);
  assert.ok(buyerLogin.data.token);
  assert.equal(buyerLogin.data.user.role, 'buyer');

  // Buyer cannot access Admin endpoints
  const forbidden = await apiFetch('/api/admin/overview', { token: buyerLogin.data.token });
  assert.equal(forbidden.status, 403);

  // Unauthenticated cannot access Admin endpoints
  const unauth = await apiFetch('/api/admin/overview');
  assert.equal(unauth.status, 401);
});

test('Material listing moderation, ownership enforcement, and catalog visibility', async () => {
  const seller1 = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller@atlaspolymers.com', password: 'password123' },
    })
  ).data;

  const seller2 = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'sales@greencycle.in', password: 'password123' },
    })
  ).data;

  const admin = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'anvi@admin.in', password: '12345678' },
    })
  ).data;

  // Seller 1 creates a new material -> Pending review (since autoApproveVerifiedSellers is false)
  const created = await apiFetch('/api/materials', {
    method: 'POST',
    token: seller1.token,
    body: {
      title: 'LDPE Film Grade Blown',
      category: 'Polymers',
      price: 112,
      unit: 'kg',
      moq: 500,
      stock: 5000,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.status, 'Pending review');

  // Public Marketplace hides Pending review items
  const publicList = await apiFetch('/api/materials');
  assert.equal(publicList.status, 200);
  assert.ok(!publicList.data.some((m) => m.id === created.data.id));

  // Seller 1 sees it in ?mine=true
  const mineList = await apiFetch('/api/materials?mine=true', { token: seller1.token });
  assert.equal(mineList.status, 200);
  assert.ok(mineList.data.some((m) => m.id === created.data.id));

  // Seller 2 cannot modify Seller 1's material
  const hijack = await apiFetch(`/api/materials/${created.data.id}`, {
    method: 'PUT',
    token: seller2.token,
    body: { price: 1 },
  });
  assert.equal(hijack.status, 403);

  // Admin finds auto-generated moderation item and approves it
  const modQueue = await apiFetch('/api/moderation', { token: admin.token });
  const modItem = modQueue.data.find((m) => m.targetId === created.data.id);
  assert.ok(modItem);

  const approve = await apiFetch(`/api/moderation/${modItem.id}`, {
    method: 'PUT',
    token: admin.token,
    body: { status: 'Approved' },
  });
  assert.equal(approve.status, 200);

  // Now visible in public Marketplace!
  const publicAfter = await apiFetch('/api/materials');
  assert.ok(publicAfter.data.some((m) => m.id === created.data.id && m.status === 'Published'));
});

test('RFQ creation, sealed-bid confidentiality, and transactional award workflow', async () => {
  const buyer = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'buyer@apexcorp.in', password: 'password123' },
    })
  ).data;
  const seller1 = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller@atlaspolymers.com', password: 'password123' },
    })
  ).data;
  const seller2 = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'sales@greencycle.in', password: 'password123' },
    })
  ).data;

  // Buyer creates RFQ
  const rfqRes = await apiFetch('/api/rfqs', {
    method: 'POST',
    token: buyer.token,
    body: {
      title: 'Test PVC Resin Bulk Tender',
      materialName: 'PVC Suspension Grade K67',
      category: 'Polymers',
      quantity: 10000,
      unit: 'kg',
      targetPrice: 95,
      deliveryLocation: 'Ludhiana',
    },
  });
  assert.equal(rfqRes.status, 201);
  const rfqId = rfqRes.data.id;

  // Both sellers submit sealed bids
  const bid1 = await apiFetch('/api/quotations', {
    method: 'POST',
    token: seller1.token,
    body: { rfqId, quotedQuantity: 10000, unitPrice: 94, deliveryCharge: 5000 },
  });
  assert.equal(bid1.status, 201);

  const bid2 = await apiFetch('/api/quotations', {
    method: 'POST',
    token: seller2.token,
    body: { rfqId, quotedQuantity: 10000, unitPrice: 92, deliveryCharge: 8000 },
  });
  assert.equal(bid2.status, 201);

  // Seller 1 inspects RFQ: MUST see only their own bid, NEVER Seller 2's bid!
  const seller1RfqView = await apiFetch(`/api/rfqs/${rfqId}`, { token: seller1.token });
  assert.equal(seller1RfqView.status, 200);
  assert.equal(seller1RfqView.data.bidsCount, 2);
  assert.equal(seller1RfqView.data.quotations.length, 1);
  assert.equal(seller1RfqView.data.quotations[0].sellerName, 'Atlas Polymers');

  // Seller cannot award a quotation
  const illegalAward = await apiFetch(`/api/quotations/${bid1.data.id}/award`, {
    method: 'PUT',
    token: seller1.token,
  });
  assert.equal(illegalAward.status, 403);

  // Buyer compares all 2 bids and awards bid2
  const buyerRfqView = await apiFetch(`/api/rfqs/${rfqId}`, { token: buyer.token });
  assert.equal(buyerRfqView.data.quotations.length, 2);

  const awardRes = await apiFetch(`/api/quotations/${bid2.data.id}/award`, {
    method: 'PUT',
    token: buyer.token,
  });
  assert.equal(awardRes.status, 200);
  assert.equal(awardRes.data.quotation.status, 'Awarded');
  assert.equal(awardRes.data.order.rfqRef, rfqId);

  // Competing bid1 is now marked Not selected
  const quotesCheck = await apiFetch(`/api/quotations?rfqId=${rfqId}`, { token: buyer.token });
  const q1 = quotesCheck.data.find((q) => q.id === bid1.data.id);
  assert.equal(q1.status, 'Not selected');
});

test('Atomic multi-item cart checkout, stock decrement, role-gated fulfillment & disputes', async () => {
  const buyer = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'buyer@apexcorp.in', password: 'password123' },
    })
  ).data;
  const seller1 = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller@atlaspolymers.com', password: 'password123' },
    })
  ).data;
  const admin = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'anvi@admin.in', password: '12345678' },
    })
  ).data;

  const matBefore = (await apiFetch('/api/materials/MAT-101')).data;

  // Multi-item checkout
  const checkout = await apiFetch('/api/orders', {
    method: 'POST',
    token: buyer.token,
    body: {
      deliveryAddress: 'Apex Plant 1, Ludhiana',
      items: [
        { materialId: 'MAT-101', quantity: 1000 },
        { materialId: 'MAT-102', quantity: 2000 },
      ],
    },
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.data.count, 2);

  const matAfter = (await apiFetch('/api/materials/MAT-101')).data;
  assert.equal(matAfter.stock, matBefore.stock - 1000);

  const atlasOrder = checkout.data.orders.find((o) => o.sellerName === 'Atlas Polymers');
  assert.ok(atlasOrder);

  // Buyer CANNOT confirm order (Seller responsibility)
  const buyerAdvanceFail = await apiFetch(`/api/orders/${atlasOrder.id}/advance`, {
    method: 'PUT',
    token: buyer.token,
  });
  assert.equal(buyerAdvanceFail.status, 403);

  // Seller advances Processing -> Confirmed -> Dispatched
  const confirm = await apiFetch(`/api/orders/${atlasOrder.id}/advance`, {
    method: 'PUT',
    token: seller1.token,
  });
  assert.equal(confirm.status, 200);
  assert.equal(confirm.data.order.status, 'Confirmed');

  const dispatch = await apiFetch(`/api/orders/${atlasOrder.id}/advance`, {
    method: 'PUT',
    token: seller1.token,
    body: { carrier: 'BlueDart Heavy Freight', trackingNumber: 'BD-889911' },
  });
  assert.equal(dispatch.status, 200);
  assert.equal(dispatch.data.order.status, 'Dispatched');
  assert.equal(dispatch.data.order.trackingNumber, 'BD-889911');

  // Seller CANNOT mark Delivered (only Buyer can release Escrow!)
  const sellerDeliverFail = await apiFetch(`/api/orders/${atlasOrder.id}/advance`, {
    method: 'PUT',
    token: seller1.token,
  });
  assert.equal(sellerDeliverFail.status, 403);

  // Buyer confirms delivery -> Delivered & Escrow Released
  const deliver = await apiFetch(`/api/orders/${atlasOrder.id}/advance`, {
    method: 'PUT',
    token: buyer.token,
  });
  assert.equal(deliver.status, 200);
  assert.equal(deliver.data.order.status, 'Delivered');
  assert.match(deliver.data.order.paymentStatus, /Escrow Released/);

  // Buyer raises dispute on second order -> enters Admin moderation queue
  const gcOrder = checkout.data.orders.find((o) => o.sellerName === 'GreenCycle Materials');
  const dispute = await apiFetch(`/api/orders/${gcOrder.id}/dispute`, {
    method: 'POST',
    token: buyer.token,
    body: { reason: 'Moisture content exceeded spec' },
  });
  assert.equal(dispute.status, 200);
  assert.equal(dispute.data.order.status, 'Disputed');

  const modQueue = await apiFetch('/api/moderation', { token: admin.token });
  assert.ok(modQueue.data.some((m) => m.targetId === gcOrder.id && m.type === 'Report'));
});

test('Admin Portal PostgreSQL console executes real SQL queries & protects passwords', async () => {
  const admin = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'anvi@admin.in', password: '12345678' },
    })
  ).data;

  // Anvi's sample queries from PostgresSection.jsx
  const sampleQueries = [
    'SHOW TABLES;',
    "SELECT id, name, email, role, verified FROM users WHERE role = 'admin';",
    'SELECT id, title, category, price, stock, status FROM materials ORDER BY price DESC LIMIT 5;',
    'SELECT id, title, materialName, quantity, targetPrice, status FROM rfqs;',
    'SELECT id, orderNumber, buyerName, sellerName, totalAmount, status FROM orders;',
    'SELECT * FROM users;',
  ];

  for (const sql of sampleQueries) {
    const res = await apiFetch('/api/admin/postgres/query', {
      method: 'POST',
      token: admin.token,
      body: { sql },
    });
    assert.equal(res.status, 200, `Query failed: ${sql} -> ${JSON.stringify(res.data)}`);
    assert.ok(Array.isArray(res.data.rows));
    // Verify password hashes are NEVER exposed
    for (const row of res.data.rows) {
      assert.equal(Object.prototype.hasOwnProperty.call(row, 'password'), false);
    }
  }

  // Block mutating/injected SQL
  const badSql1 = await apiFetch('/api/admin/postgres/query', {
    method: 'POST',
    token: admin.token,
    body: { sql: 'DROP TABLE users;' },
  });
  assert.equal(badSql1.status, 400);

  const badSql2 = await apiFetch('/api/admin/postgres/query', {
    method: 'POST',
    token: admin.token,
    body: { sql: 'SELECT 1; DELETE FROM users;' },
  });
  assert.equal(badSql2.status, 400);
});

test('Completed purchase seller feedback workflow and Admin moderation review', async () => {
  const buyer = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'buyer@apexcorp.in', password: 'password123' },
    })
  ).data;
  const admin = (
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'anvi@admin.in', password: '12345678' },
    })
  ).data;

  // Cannot review a non-delivered order (ORD-2082 is Processing)
  const badPending = await apiFetch('/api/feedbacks', {
    method: 'POST',
    token: buyer.token,
    body: {
      orderId: 'ORD-2082',
      rating: 5,
      comment: 'Trying early feedback before delivery',
    },
  });
  assert.equal(badPending.status, 400);

  // Submit feedback for completed Delivered purchase (ORD-2076 owned by buyer@apexcorp.in)
  const created = await apiFetch('/api/feedbacks', {
    method: 'POST',
    token: buyer.token,
    body: {
      orderId: 'ORD-2076',
      rating: 5,
      title: 'Uniform particle size & punctual freight',
      comment: 'All 16,000 kg delivered cleanly on time via Safexpress.',
      tags: ['On-Time Delivery', 'Spec Compliant'],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.sellerName, 'MineralCore Industries');
  assert.equal(created.data.status, 'Pending Review');

  // Prevent duplicate feedback on same order
  const dup = await apiFetch('/api/feedbacks', {
    method: 'POST',
    token: buyer.token,
    body: {
      orderId: 'ORD-2076',
      rating: 4,
      comment: 'Duplicate test',
    },
  });
  assert.equal(dup.status, 409);

  // Buyer Dashboard sees feedbacks & summaries across various sellers
  const listForDashboard = await apiFetch('/api/feedbacks', { token: buyer.token });
  assert.equal(listForDashboard.status, 200);
  assert.ok(listForDashboard.data.some((f) => f.sellerName === 'Atlas Polymers'));
  assert.ok(listForDashboard.data.some((f) => f.id === created.data.id));

  const sellerSummaries = await apiFetch('/api/feedbacks/sellers', { token: buyer.token });
  assert.equal(sellerSummaries.status, 200);
  assert.ok(sellerSummaries.data.some((s) => s.sellerName === 'MineralCore Industries'));

  // Admin approves feedback with review note
  const approved = await apiFetch(`/api/admin/feedbacks/${created.data.id}`, {
    method: 'PUT',
    token: admin.token,
    body: { status: 'Approved', adminNote: 'Verified against proof of delivery.' },
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.status, 'Approved');
  assert.equal(approved.data.adminNote, 'Verified against proof of delivery.');

  // Admin flags a feedback -> hidden from public Buyer Dashboard feed, retained in Admin list
  const flagged = await apiFetch(`/api/admin/feedbacks/${created.data.id}`, {
    method: 'PUT',
    token: admin.token,
    body: { status: 'Flagged', adminNote: 'Flagged for re-verification' },
  });
  assert.equal(flagged.status, 200);
  assert.equal(flagged.data.status, 'Flagged');

  const publicAfterFlag = await apiFetch('/api/feedbacks', { token: buyer.token });
  assert.equal(publicAfterFlag.data.some((f) => f.id === created.data.id), false);

  const adminList = await apiFetch('/api/admin/feedbacks', { token: admin.token });
  assert.ok(adminList.data.some((f) => f.id === created.data.id && f.status === 'Flagged'));
});
