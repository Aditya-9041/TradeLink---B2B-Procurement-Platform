import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { repo } from '../db/repository.js';

export const AUTH_COOKIE_NAME = 'tradelink_token';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      company: user.company,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd && process.env.COOKIE_SECURE === 'true',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
}

export function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

async function resolveUserFromToken(token) {
  if (!token) return null;
  const decoded = jwt.verify(token, config.jwtSecret);
  const user = await repo.getUserById(decoded.sub);
  if (!user) return null;
  if (user.suspended) {
    const err = new Error('This account has been suspended by an administrator');
    err.status = 403;
    throw err;
  }
  return user;
}

export async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      req.user = await resolveUserFromToken(token);
    } else {
      req.user = null;
    }
    next();
  } catch {
    req.user = null;
    next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or invalid user. Please sign in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    const status = err.status || 401;
    res.status(status).json({ error: err.status === 403 ? err.message : 'Invalid or expired authentication token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}. Current role: ${req.user.role}.`,
      });
    }
    next();
  };
}
