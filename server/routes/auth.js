import express from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import db from '../db.js';
import {
  getCookieName,
  getCookieOptions,
  requireAdmin,
  requireAuth,
  signAuthToken,
  toSafeUser,
} from '../middleware/auth.js';

const router = express.Router();

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizePhone(value) {
  let cleaned = String(value ?? '').replace(/[\s\-()]/g, '').trim();
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  }
  return cleaned;
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many registration attempts. Please try again later.' },
});

const registerSchema = z
  .object({
    fullName: z.string().optional(),
    name: z.string().optional(),
    email: z.string({ required_error: 'Email is required.' }).trim().toLowerCase().email('Please enter a valid email address.').max(150),
    phone: z.string({ required_error: 'Phone number is required.' }),
    password: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long.')
      .max(128, 'Password must be at most 128 characters long.'),
    confirmPassword: z.string().optional(),
    confirm_password: z.string().optional(),
    businessName: z.string().optional(),
    business_name: z.string().optional(),
    category: z.string().optional(),
    gstin: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const resolvedName = sanitizeText(data.fullName ?? data.name ?? '');
    if (resolvedName.length < 3 || resolvedName.length > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fullName'],
        message: 'Full name must be between 3 and 100 characters.',
      });
    }

    const normalizedPhone = normalizePhone(data.phone);
    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phone'],
        message: 'Phone number must be a valid 10-digit number.',
      });
    }

    const confirmPass = data.confirmPassword ?? data.confirm_password;
    if (!confirmPass) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Confirm password is required.',
      });
    } else if (confirmPass !== data.password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      });
    }

    const gstin = sanitizeText(data.gstin ?? '').toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gstin'],
        message: 'GSTIN must be a valid 15-character alphanumeric code.',
      });
    }
  });

const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required.' }).trim().toLowerCase().email('Please enter a valid email address.'),
  password: z.string({ required_error: 'Password is required.' }).min(1, 'Password is required.').max(128),
  rememberMe: z.boolean().optional(),
});

function formatZodError(error) {
  const details = error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  return {
    error: details[0]?.message || 'Validation failed.',
    details,
  };
}

// POST /api/auth/register
router.post('/register', registerLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const data = parsed.data;
  const name = sanitizeText(data.fullName ?? data.name);
  const email = data.email;
  const phone = normalizePhone(data.phone);
  const businessName = sanitizeText(data.businessName ?? data.business_name ?? '') || name;
  const category = sanitizeText(data.category ?? '') || 'Wholesale Buyer';
  const gstin = sanitizeText(data.gstin ?? '').toUpperCase() || null;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  try {
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, phone, business_name, category, gstin, role)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(name, email, passwordHash, phone, businessName, category, gstin, 'Wholesale Buyer');

    const createdRow = db
      .prepare(
        `SELECT id, name, email, phone, business_name, category, gstin, role, created_at
         FROM users
         WHERE id = ?`
      )
      .get(result.lastInsertRowid);

    const safeUser = toSafeUser(createdRow);
    const token = signAuthToken(safeUser);
    res.cookie(getCookieName(), token, getCookieOptions(true));

    return res.status(201).json({
      message: 'Account registered successfully.',
      user: safeUser,
      token,
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { email, password, rememberMe } = parsed.data;

  const userRow = db
    .prepare(
      `SELECT id, name, email, password_hash, phone, business_name, category, gstin, role, created_at
       FROM users
       WHERE email = ?`
    )
    .get(email);

  if (!userRow) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const passwordMatch = await bcrypt.compare(password, userRow.password_hash);
  if (!passwordMatch) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const safeUser = toSafeUser(userRow);
  const token = signAuthToken(safeUser);
  res.cookie(getCookieName(), token, getCookieOptions(rememberMe !== false));

  return res.status(200).json({
    message: 'Login successful.',
    user: safeUser,
    token,
  });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie(getCookieName(), getCookieOptions(false));
  return res.status(200).json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json({ user: req.user });
});

// GET /api/auth/admin-check (verifies admin-only authorization middleware)
router.get('/admin-check', requireAuth, requireAdmin, (req, res) => {
  return res.status(200).json({
    message: 'Admin access verified.',
    user: req.user,
  });
});

export default router;
