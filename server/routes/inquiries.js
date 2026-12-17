import express from 'express';
import { z } from 'zod';
import db from '../db.js';

const router = express.Router();

function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function formatZodError(error) {
  const details = error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  return {
    success: false,
    error: details[0]?.message || 'Validation failed.',
    details,
  };
}

const createInquirySchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .transform(sanitizeText)
    .refine((v) => v.length >= 2 && v.length <= 100, {
      message: 'Name must be between 2 and 100 characters.',
    }),
  email: z
    .string({ required_error: 'Email is required.' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(150),
  phone: z
    .string()
    .transform(sanitizeText)
    .optional()
    .default(''),
  subject: z
    .string({ required_error: 'Subject is required.' })
    .transform(sanitizeText)
    .refine((v) => v.length >= 2 && v.length <= 150, {
      message: 'Subject must be between 2 and 150 characters.',
    }),
  message: z
    .string({ required_error: 'Message is required.' })
    .transform(sanitizeText)
    .refine((v) => v.length >= 5 && v.length <= 2000, {
      message: 'Message must be between 5 and 2000 characters.',
    }),
});

// POST /api/inquiries (public)
router.post('/', (req, res) => {
  const parsed = createInquirySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { name, email, phone, subject, message } = parsed.data;

  try {
    const result = db
      .prepare(
        `INSERT INTO inquiries (name, email, phone, subject, message, status)
         VALUES (?, ?, ?, ?, ?, 'New')`
      )
      .run(name, email, phone, subject, message);

    const created = db
      .prepare('SELECT id, name, email, phone, subject, message, status, created_at FROM inquiries WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Inquiry submitted successfully.',
      inquiry: created,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to submit inquiry.' });
  }
});

export default router;
