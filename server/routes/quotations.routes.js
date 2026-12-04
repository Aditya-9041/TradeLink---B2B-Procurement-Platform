import { Router } from 'express';
import { repo } from '../db/repository.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/quotations', requireAuth, async (req, res, next) => {
  try {
    const quotes = await repo.getQuotations(req.query.rfqId || null, req.user);
    res.json(quotes);
  } catch (err) {
    next(err);
  }
});

router.post('/quotations', requireAuth, requireRole('seller', 'admin'), async (req, res, next) => {
  try {
    const { rfqId, quotedQuantity, unitPrice } = req.body;
    if (!rfqId || !quotedQuantity || Number(quotedQuantity) <= 0 || !unitPrice || Number(unitPrice) <= 0) {
      return res.status(400).json({ error: 'RFQ ID, positive quoted quantity, and positive unit price are required' });
    }
    const created = await repo.addQuotation(req.body, req.user);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/quotations/:id/shortlist', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const shortlisted = await repo.shortlistQuotation(req.params.id, req.user);
    if (!shortlisted) return res.status(404).json({ error: 'Quotation not found' });
    res.json({ success: true, quotation: shortlisted });
  } catch (err) {
    next(err);
  }
});

router.put('/quotations/:id/award', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const result = await repo.awardQuotation(req.params.id, req.user);
    if (!result) return res.status(404).json({ error: 'Quotation not found' });
    res.json({
      success: true,
      message: 'Quotation successfully awarded! Purchase order generated in PostgreSQL.',
      quotation: result.quote,
      order: result.order,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
