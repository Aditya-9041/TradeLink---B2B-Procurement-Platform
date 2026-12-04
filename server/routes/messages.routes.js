import { Router } from 'express';
import { repo } from '../db/repository.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/messages/threads', requireAuth, async (req, res, next) => {
  try {
    const threads = await repo.getMessageThreads(req.user);
    res.json(threads);
  } catch (err) {
    next(err);
  }
});

router.get('/messages', requireAuth, async (req, res, next) => {
  try {
    const messages = await repo.getMessages(req.query.threadId || null, req.user);
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.post('/messages', requireAuth, async (req, res, next) => {
  try {
    const { threadId, text } = req.body;
    if (!threadId || !text || !text.trim()) {
      return res.status(400).json({ error: 'threadId and non-empty message text are required' });
    }
    const created = await repo.addMessage(req.body, req.user);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
