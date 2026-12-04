import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { pgEngine } from './db/engine.js';
import { repo } from './db/repository.js';
import {
  buildCorsMiddleware,
  buildHelmetMiddleware,
  buildCompressionMiddleware,
  apiRateLimiter,
  requestLogger,
  errorHandler,
} from './middleware/security.js';
import authRoutes from './routes/auth.routes.js';
import materialsRoutes from './routes/materials.routes.js';
import rfqsRoutes from './routes/rfqs.routes.js';
import quotationsRoutes from './routes/quotations.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import messagesRoutes from './routes/messages.routes.js';
import feedbacksRoutes from './routes/feedbacks.routes.js';
import adminRoutes from './routes/admin.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(buildCompressionMiddleware());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestLogger);

  // Liveness & PostgreSQL readiness probes
  app.get('/api/health', (req, res) => {
    const dbInfo = pgEngine.getEngineInfo();
    res.json({
      status: 'healthy',
      platform: 'TradeLink B2B Procurement Engine',
      environment: config.nodeEnv,
      database: dbInfo.targetDialect,
      driver: dbInfo.driver,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/ready', async (req, res) => {
    try {
      await repo.ping();
      const dbInfo = pgEngine.getEngineInfo();
      res.json({
        ready: true,
        driver: dbInfo.driver,
        database: dbInfo.database,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({ ready: false, error: err.message });
    }
  });

  // Rate-limited REST API routes
  app.use('/api', apiRateLimiter);
  app.use('/api', authRoutes);
  app.use('/api', materialsRoutes);
  app.use('/api', rfqsRoutes);
  app.use('/api', quotationsRoutes);
  app.use('/api', ordersRoutes);
  app.use('/api', messagesRoutes);
  app.use('/api', feedbacksRoutes);
  app.use('/api', adminRoutes);

  // Unknown API endpoints return structured 404 JSON
  app.use('/api/*', (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  // Redirect /admin to standalone Admin Portal
  app.get(['/admin', '/admin/'], (req, res) => {
    res.redirect('/admin.html');
  });

  // Serve production React build when dist/ exists
  const DIST_PATH = path.resolve(__dirname, '../dist');
  if (fs.existsSync(DIST_PATH)) {
    app.use(express.static(DIST_PATH));
    app.get('*', (req, res, next) => {
      if (req.url.startsWith('/api')) return next();
      if (req.url.startsWith('/admin.html') && fs.existsSync(path.join(DIST_PATH, 'admin.html'))) {
        return res.sendFile(path.join(DIST_PATH, 'admin.html'));
      }
      res.sendFile(path.join(DIST_PATH, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

export async function startServer() {
  await repo.init();
  const app = createApp();
  const dbInfo = pgEngine.getEngineInfo();

  const server = app.listen(config.port, () => {
    console.log(`🚀 TradeLink API Server running at http://localhost:${config.port}`);
    console.log(`🐘 PostgreSQL Engine: ${dbInfo.targetDialect} [${dbInfo.activeMode}]`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Shutdown] Received ${signal}. Closing HTTP server & PostgreSQL connections...`);
    server.close(async () => {
      await pgEngine.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return { app, server };
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('❌ Failed to start TradeLink server:', err);
    process.exit(1);
  });
}
