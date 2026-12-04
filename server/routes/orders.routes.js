import { Router } from 'express';
import { repo } from '../db/repository.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const orders = await repo.getOrders(req.user);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:id', requireAuth, async (req, res, next) => {
  try {
    const order = await repo.getOrderById(req.params.id, req.user);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.post('/orders', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const orders = await repo.createOrders(req.body, req.user);
    res.status(201).json({
      ...orders[0],
      orders,
      count: orders.length,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/orders/:id/advance', requireAuth, async (req, res, next) => {
  try {
    const { carrier, trackingNumber } = req.body || {};
    const updated = await repo.advanceOrderStatus(
      req.params.id,
      { carrier, trackingNumber },
      req.user
    );
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, order: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:id/dispute', requireAuth, async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    const updated = await repo.disputeOrder(req.params.id, reason, req.user);
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, order: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
