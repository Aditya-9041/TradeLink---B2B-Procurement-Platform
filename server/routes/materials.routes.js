import { Router } from 'express';
import { repo } from '../db/repository.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/materials', optionalAuth, async (req, res, next) => {
  try {
    if (req.query.mine === 'true' && !req.user) {
      return res.status(401).json({ error: 'Sign in required to view your seller inventory' });
    }
    const materials = await repo.getMaterials(req.query, req.user);
    res.json(materials);
  } catch (err) {
    next(err);
  }
});

router.get('/materials/:id', optionalAuth, async (req, res, next) => {
  try {
    const material = await repo.getMaterialById(req.params.id);
    if (!material) return res.status(404).json({ error: 'Material not found' });

    const isAdmin = req.user?.role === 'admin';
    const isOwner =
      req.user &&
      ((material.sellerId && material.sellerId === req.user.id) ||
        [req.user.name, req.user.company]
          .filter(Boolean)
          .map((s) => s.toLowerCase())
          .includes((material.sellerName || '').toLowerCase()));

    if (material.status !== 'Published' && !isAdmin && !isOwner) {
      return res.status(404).json({ error: 'Material is not published in the marketplace' });
    }
    res.json(material);
  } catch (err) {
    next(err);
  }
});

router.post('/materials', requireAuth, requireRole('seller', 'admin'), async (req, res, next) => {
  try {
    const { title, category, price, moq, stock } = req.body;
    if (!title || !category || price === undefined || Number(price) <= 0) {
      return res.status(400).json({ error: 'Valid title, category, and positive price are required' });
    }
    if (moq !== undefined && Number(moq) < 1) {
      return res.status(400).json({ error: 'Minimum order quantity (MOQ) must be at least 1' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ error: 'Stock cannot be negative' });
    }
    const created = await repo.addMaterial(req.body, req.user);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/materials/:id', requireAuth, requireRole('seller', 'admin'), async (req, res, next) => {
  try {
    const updated = await repo.updateMaterial(req.params.id, req.body, req.user);
    if (!updated) return res.status(404).json({ error: 'Material not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/materials/:id', requireAuth, requireRole('seller', 'admin'), async (req, res, next) => {
  try {
    const ok = await repo.deleteMaterial(req.params.id, req.user);
    if (!ok) return res.status(404).json({ error: 'Material not found' });
    res.json({ success: true, message: 'Material deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
