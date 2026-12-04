import { Router } from 'express';
import { repo } from '../db/repository.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/rfqs', optionalAuth, async (req, res, next) => {
  try {
    const rfqs = await repo.getRfqs(req.user);
    if (!req.user) {
      return res.json(rfqs.map(({ buyerContact: _, ...rest }) => rest));
    }
    res.json(rfqs);
  } catch (err) {
    next(err);
  }
});

router.get('/rfqs/:id', optionalAuth, async (req, res, next) => {
  try {
    const rfq = await repo.getRfqById(req.params.id, req.user);
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });
    if (!req.user) {
      const { buyerContact: _, ...sanitized } = rfq;
      return res.json(sanitized);
    }
    res.json(rfq);
  } catch (err) {
    next(err);
  }
});

router.post('/rfqs', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const { title, materialName, quantity } = req.body;
    if (!title || !materialName || !quantity || Number(quantity) <= 0) {
      return res.status(400).json({ error: 'Title, material name, and positive quantity are required' });
    }
    const created = await repo.addRfq(req.body, req.user);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/rfqs/:id/status', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'Status is required' });
    const updated = await repo.updateRfqStatus(req.params.id, status, req.user);
    if (!updated) return res.status(404).json({ error: 'RFQ not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
