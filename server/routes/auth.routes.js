import { Router } from 'express';
import { config } from '../config/env.js';
import { repo } from '../db/repository.js';
import { authRateLimiter } from '../middleware/security.js';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
  requireRole,
} from '../middleware/auth.js';

const router = Router();

router.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await repo.authenticate(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email address or password' });
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ success: true, token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/register', authRateLimiter, async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password, and role are required' });
    }
    const user = await repo.addUser(req.body, { allowAdmin: false });
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/demo', async (req, res, next) => {
  try {
    if (!config.enableDemoLogin) {
      return res.status(403).json({ error: 'Demo persona login is disabled in this environment' });
    }
    const role = (req.body?.role || 'buyer').toLowerCase();
    const demoEmailMap = {
      buyer: 'buyer@apexcorp.in',
      seller: 'seller@atlaspolymers.com',
      admin: 'anvi@admin.in',
    };
    const email = demoEmailMap[role];
    if (!email) {
      return res.status(400).json({ error: 'Invalid demo role. Use buyer, seller, or admin.' });
    }
    const user = await repo.getUserByEmail(email, false);
    if (!user) {
      return res.status(404).json({ error: `Demo user ${email} not found in database` });
    }
    if (user.suspended) {
      return res.status(403).json({ error: 'This demo account is currently suspended' });
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ success: true, token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.get('/users', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const users = await repo.getUsers(req.query);
    res.json(users);
  } catch (err) {
    next(err);
  }
});

export default router;
