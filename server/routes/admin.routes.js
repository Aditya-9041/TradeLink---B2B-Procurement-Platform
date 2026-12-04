import { Router } from 'express';
import { config } from '../config/env.js';
import { repo } from '../db/repository.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const getActor = (req) => {
  if (req.user) return `${req.user.name} (${req.user.email})`;
  return req.headers['x-admin-actor'] || 'Anvi (anvi@admin.in)';
};

// Public safe summary endpoints
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await repo.getStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/settings/public', async (req, res, next) => {
  try {
    const s = await repo.getSettings();
    res.json({
      platformName: s.platformName,
      platformFeePercent: s.platformFeePercent,
      gstRatePercent: s.gstRatePercent,
      escrowEnabled: s.escrowEnabled,
      autoApproveVerifiedSellers: s.autoApproveVerifiedSellers,
      requireKycForRfqs: s.requireKycForRfqs,
      maintenanceMode: s.maintenanceMode,
      defaultCurrency: s.defaultCurrency,
      supportEmail: s.supportEmail,
    });
  } catch (err) {
    next(err);
  }
});

// All governance, moderation, database & admin console routes require verified Admin JWT
router.use('/admin', requireAuth, requireRole('admin'));

router.get('/database/info', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    res.json(await repo.getDatabaseInfo());
  } catch (err) {
    next(err);
  }
});

router.get('/moderation', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    res.json(await repo.getModerationQueue());
  } catch (err) {
    next(err);
  }
});

router.put('/moderation/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'Status is required' });
    const updated = await repo.updateModerationItem(req.params.id, status, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Moderation item not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/reset', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!config.enableDbReset) {
      return res.status(403).json({ error: 'Database reset is disabled in this environment' });
    }
    const overview = await repo.reset();
    res.json({
      success: true,
      message: 'PostgreSQL database reset to clean initial baseline.',
      overview,
    });
  } catch (err) {
    next(err);
  }
});

// ================= ADMIN PORTAL REST API =================
router.get('/admin/overview', async (req, res, next) => {
  try {
    res.json(await repo.getAdminOverview());
  } catch (err) {
    next(err);
  }
});

router.get('/admin/users', async (req, res, next) => {
  try {
    res.json(await repo.getUsers(req.query));
  } catch (err) {
    next(err);
  }
});

router.post('/admin/users', async (req, res, next) => {
  try {
    const created = await repo.addUser(req.body, { allowAdmin: true });
    await repo.addAuditLog(getActor(req), 'USER_CREATED', created.email, `Created ${created.role} account`);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/admin/users/:id', async (req, res, next) => {
  try {
    const updated = await repo.updateUser(req.params.id, req.body, getActor(req));
    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/users/:id', async (req, res, next) => {
  try {
    const ok = await repo.deleteUser(req.params.id, getActor(req));
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/materials/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const updated = await repo.updateMaterialStatus(req.params.id, status, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Material not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/rfqs/:id', async (req, res, next) => {
  try {
    const ok = await repo.deleteRfq(req.params.id, getActor(req));
    if (!ok) return res.status(404).json({ error: 'RFQ not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/quotations/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const updated = await repo.updateQuotationStatus(req.params.id, status, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Quotation not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.put('/admin/orders/:id', async (req, res, next) => {
  try {
    const updated = await repo.updateOrder(req.params.id, req.body, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/moderation', async (req, res, next) => {
  try {
    if (!req.body.entity) return res.status(400).json({ error: 'Entity/subject is required' });
    const created = await repo.addModerationItem(req.body, getActor(req));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/messages/:id', async (req, res, next) => {
  try {
    const ok = await repo.deleteMessage(req.params.id, getActor(req));
    if (!ok) return res.status(404).json({ error: 'Message not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/settings', async (req, res, next) => {
  try {
    res.json(await repo.getSettings());
  } catch (err) {
    next(err);
  }
});

router.put('/admin/settings', async (req, res, next) => {
  try {
    res.json(await repo.updateSettings(req.body, getActor(req)));
  } catch (err) {
    next(err);
  }
});

router.get('/admin/audit-logs', async (req, res, next) => {
  try {
    res.json(await repo.getAuditLogs());
  } catch (err) {
    next(err);
  }
});

// ================= SELLER FEEDBACK GOVERNANCE =================
router.get('/admin/feedbacks', async (req, res, next) => {
  try {
    res.json(await repo.getFeedbacks({ includeFlagged: true }));
  } catch (err) {
    next(err);
  }
});

router.put('/admin/feedbacks/:id', async (req, res, next) => {
  try {
    const updated = await repo.reviewFeedback(req.params.id, req.body, getActor(req));
    if (!updated) return res.status(404).json({ error: 'Feedback not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/feedbacks/:id', async (req, res, next) => {
  try {
    const ok = await repo.deleteFeedback(req.params.id, getActor(req));
    if (!ok) return res.status(404).json({ error: 'Feedback not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ================= POSTGRESQL CONSOLE ENDPOINTS =================
router.get('/admin/postgres/info', async (req, res, next) => {
  try {
    const [dbInfo, pgCfg, tables] = await Promise.all([
      repo.getDatabaseInfo(),
      repo.getPostgresConfig(),
      repo.getPostgresTables(),
    ]);
    res.json({
      ...dbInfo,
      postgres: pgCfg,
      tables,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/postgres/config', async (req, res, next) => {
  try {
    res.json(await repo.updatePostgresConfig(req.body, getActor(req)));
  } catch (err) {
    next(err);
  }
});

router.get('/admin/postgres/tables', async (req, res, next) => {
  try {
    res.json(await repo.getPostgresTables());
  } catch (err) {
    next(err);
  }
});

router.get('/admin/postgres/tables/:table', async (req, res, next) => {
  try {
    const data = await repo.getPostgresTableRows(req.params.table);
    if (!data) return res.status(404).json({ error: 'Table not found' });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/postgres/tables/:table/rows/:id', async (req, res, next) => {
  try {
    const ok = await repo.deletePostgresRow(req.params.table, req.params.id, getActor(req));
    if (!ok) return res.status(404).json({ error: 'Row not found or cannot be deleted' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/postgres/query', async (req, res, next) => {
  try {
    const result = await repo.executeSafeSql(req.body.sql, getActor(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/admin/postgres/schema.sql', (req, res, next) => {
  try {
    res.type('text/plain').send(repo.getSchemaSql());
  } catch (err) {
    next(err);
  }
});

export default router;
