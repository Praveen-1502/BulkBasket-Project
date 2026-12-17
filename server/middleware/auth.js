import jwt from 'jsonwebtoken';
import db from '../db.js';

const DEFAULT_COOKIE_NAME = 'bb_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getCookieName() {
  return process.env.COOKIE_NAME || DEFAULT_COOKIE_NAME;
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured in .env with at least 16 characters.');
  }
  return secret;
}

export function getCookieOptions(rememberMe = true) {
  const isProd = process.env.NODE_ENV === 'production';
  const opts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  };
  if (rememberMe) {
    opts.maxAge = SEVEN_DAYS_MS;
  }
  return opts;
}

export function toSafeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    businessName: row.business_name,
    category: row.category,
    gstin: row.gstin || '',
    role: row.role,
    createdAt: row.created_at,
  };
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

export function extractToken(req) {
  const cookieToken = req.cookies?.[getCookieName()];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return null;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch (err) {
    if (req.cookies?.[getCookieName()]) {
      res.clearCookie(getCookieName(), getCookieOptions(false));
    }
    const message =
      err.name === 'TokenExpiredError'
        ? 'Session expired. Please sign in again.'
        : 'Invalid authentication token.';
    return res.status(401).json({ error: message });
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  const row = db
    .prepare(
      `SELECT id, name, email, phone, business_name, category, gstin, role, created_at
       FROM users
       WHERE id = ?`
    )
    .get(userId);

  if (!row) {
    if (req.cookies?.[getCookieName()]) {
      res.clearCookie(getCookieName(), getCookieOptions(false));
    }
    return res.status(401).json({ error: 'User account no longer exists.' });
  }

  req.user = toSafeUser(row);
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}
