import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

export function buildCorsMiddleware() {
  const rawOrigin = config.corsOrigin;
  if (!rawOrigin || rawOrigin === '*') {
    return cors({
      origin: true,
      credentials: true,
    });
  }
  const allowed = rawOrigin.split(',').map((o) => o.trim()).filter(Boolean);
  return cors({
    origin: (origin, callback) => {
      if (!origin || allowed.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed by CORS policy`));
    },
    credentials: true,
  });
}

export function buildHelmetMiddleware() {
  return helmet({
    contentSecurityPolicy: false, // Allows Vite dev HMR, Google Fonts, and A4 print preview cleanly
    crossOriginEmbedderPolicy: false,
  });
}

export function buildCompressionMiddleware() {
  return compression();
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 1000 : 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes and try again.' },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 5000 : 800,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please slow down requests.' },
});

export function requestLogger(req, res, next) {
  if (config.nodeEnv === 'test') return next();
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    if (req.originalUrl.startsWith('/api')) {
      console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
    }
  });
  next();
}

export function errorHandler(err, req, res, _next) {
  const status = err.status || (err.code === '23505' ? 409 : 500);
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(status).json({
    error: config.isProd && status >= 500 ? 'Internal server error' : err.message || 'Unexpected error',
    ...(config.isProd ? {} : { code: err.code }),
  });
}
