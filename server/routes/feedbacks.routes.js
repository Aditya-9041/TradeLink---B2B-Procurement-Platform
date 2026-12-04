import { Router } from 'express';
import { repo } from '../db/repository.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/feedbacks', optionalAuth, async (req, res, next) => {
  try {
    const mine = req.query.mine === 'true';
    const includeFlagged = req.user?.role === 'admin' && req.query.all === 'true';
    const list = await repo.getFeedbacks(
      {
        sellerId: req.query.sellerId,
        sellerName: req.query.sellerName,
        orderId: req.query.orderId,
        mine,
        includeFlagged,
      },
      req.user
    );
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.get('/feedbacks/sellers', async (req, res, next) => {
  try {
    const summaries = await repo.getSellerFeedbackSummaries();
    res.json(summaries);
  } catch (err) {
    next(err);
  }
});

router.post('/feedbacks', requireAuth, requireRole('buyer', 'admin'), async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;
    if (!orderId || rating === undefined || !comment || !String(comment).trim()) {
      return res.status(400).json({ error: 'Order ID, rating (1-5), and feedback comment are required' });
    }
    const created = await repo.createFeedback(req.body, req.user);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
