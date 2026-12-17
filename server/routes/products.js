import express from 'express';
import { z } from 'zod';
import db from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';

const PRODUCT_COLUMNS = `
  id, name, category, pack_size, price, mrp, rating, reviews,
  image, in_stock, stock_count, description, created_at, updated_at
`;

const SORT_WHITELIST = {
  price_asc: 'price ASC, id ASC',
  price_desc: 'price DESC, id ASC',
  name_asc: 'name COLLATE NOCASE ASC, id ASC',
  name_desc: 'name COLLATE NOCASE DESC, id ASC',
};

function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId ?? ''))) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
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

const createProductSchema = z
  .object({
    name: z
      .string({ required_error: 'Product name is required.' })
      .transform(sanitizeText)
      .refine((v) => v.length >= 2 && v.length <= 150, {
        message: 'Product name must be between 2 and 150 characters.',
      }),
    category: z
      .string({ required_error: 'Category is required.' })
      .transform(sanitizeText)
      .refine((v) => v.length >= 2 && v.length <= 60, {
        message: 'Category must be between 2 and 60 characters.',
      }),
    pack_size: z.string().optional(),
    packSize: z.string().optional(),
    price: z
      .number({
        required_error: 'Price is required.',
        invalid_type_error: 'Price must be an integer greater than 0.',
      })
      .int('Price must be an integer.')
      .positive('Price must be greater than 0.'),
    mrp: z
      .number({ invalid_type_error: 'MRP must be an integer greater than 0.' })
      .int('MRP must be an integer.')
      .positive('MRP must be greater than 0.')
      .optional(),
    stock_count: z
      .number({ invalid_type_error: 'Stock count must be an integer >= 0.' })
      .int('Stock count must be an integer.')
      .min(0, 'Stock count cannot be negative.')
      .optional(),
    stockCount: z
      .number({ invalid_type_error: 'Stock count must be an integer >= 0.' })
      .int('Stock count must be an integer.')
      .min(0, 'Stock count cannot be negative.')
      .optional(),
    stock: z
      .number({ invalid_type_error: 'Stock must be an integer >= 0.' })
      .int('Stock must be an integer.')
      .min(0, 'Stock cannot be negative.')
      .optional(),
    rating: z
      .number({ invalid_type_error: 'Rating must be a number between 0 and 5.' })
      .min(0, 'Rating cannot be less than 0.')
      .max(5, 'Rating cannot exceed 5.')
      .optional(),
    reviews: z
      .number({ invalid_type_error: 'Reviews must be a non-negative integer.' })
      .int('Reviews must be an integer.')
      .min(0, 'Reviews cannot be negative.')
      .optional(),
    image: z.string().optional(),
    description: z
      .string({ required_error: 'Description is required.' })
      .transform(sanitizeText)
      .refine((v) => v.length >= 3 && v.length <= 1000, {
        message: 'Description must be between 3 and 1000 characters.',
      }),
  })
  .superRefine((data, ctx) => {
    const resolvedPack = sanitizeText(data.pack_size ?? data.packSize ?? '');
    if (resolvedPack.length < 1 || resolvedPack.length > 80) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pack_size'],
        message: 'Pack size (pack_size) is required and must be 1 to 80 characters.',
      });
    }

    const resolvedStock = data.stock_count ?? data.stockCount ?? data.stock;
    if (resolvedStock === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stock_count'],
        message: 'Stock count (stock_count) is required and must be an integer >= 0.',
      });
    }
  });

const updateProductSchema = z
  .object({
    name: z
      .string()
      .transform(sanitizeText)
      .refine((v) => v.length >= 2 && v.length <= 150, {
        message: 'Product name must be between 2 and 150 characters.',
      })
      .optional(),
    category: z
      .string()
      .transform(sanitizeText)
      .refine((v) => v.length >= 2 && v.length <= 60, {
        message: 'Category must be between 2 and 60 characters.',
      })
      .optional(),
    pack_size: z
      .string()
      .transform(sanitizeText)
      .refine((v) => v.length >= 1 && v.length <= 80, {
        message: 'Pack size must be between 1 and 80 characters.',
      })
      .optional(),
    packSize: z
      .string()
      .transform(sanitizeText)
      .refine((v) => v.length >= 1 && v.length <= 80, {
        message: 'Pack size must be between 1 and 80 characters.',
      })
      .optional(),
    price: z
      .number({ invalid_type_error: 'Price must be an integer greater than 0.' })
      .int('Price must be an integer.')
      .positive('Price must be greater than 0.')
      .optional(),
    mrp: z
      .number({ invalid_type_error: 'MRP must be an integer greater than 0.' })
      .int('MRP must be an integer.')
      .positive('MRP must be greater than 0.')
      .optional(),
    stock_count: z
      .number({ invalid_type_error: 'Stock count must be an integer >= 0.' })
      .int('Stock count must be an integer.')
      .min(0, 'Stock count cannot be negative.')
      .optional(),
    stockCount: z
      .number({ invalid_type_error: 'Stock count must be an integer >= 0.' })
      .int('Stock count must be an integer.')
      .min(0, 'Stock count cannot be negative.')
      .optional(),
    stock: z
      .number({ invalid_type_error: 'Stock must be an integer >= 0.' })
      .int('Stock must be an integer.')
      .min(0, 'Stock cannot be negative.')
      .optional(),
    in_stock: z
      .union([z.literal(0), z.literal(1), z.boolean()])
      .optional(),
    rating: z
      .number({ invalid_type_error: 'Rating must be a number between 0 and 5.' })
      .min(0, 'Rating cannot be less than 0.')
      .max(5, 'Rating cannot exceed 5.')
      .optional(),
    reviews: z
      .number({ invalid_type_error: 'Reviews must be a non-negative integer.' })
      .int('Reviews must be an integer.')
      .min(0, 'Reviews cannot be negative.')
      .optional(),
    image: z.string().transform(sanitizeText).optional(),
    description: z
      .string()
      .transform(sanitizeText)
      .refine((v) => v.length >= 3 && v.length <= 1000, {
        message: 'Description must be between 3 and 1000 characters.',
      })
      .optional(),
  })
  .strict();

// GET /api/products (public)
router.get('/', (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const search = typeof req.query.search === 'string' ? sanitizeText(req.query.search) : '';
    if (search) {
      conditions.push("LOWER(name) LIKE LOWER(?) ESCAPE '\\'");
      params.push(`%${escapeLike(search)}%`);
    }

    const category = typeof req.query.category === 'string' ? sanitizeText(req.query.category) : '';
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';
    const orderBy = SORT_WHITELIST[sortKey] || 'id ASC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT ${PRODUCT_COLUMNS} FROM products ${whereClause} ORDER BY ${orderBy}`;
    const products = db.prepare(sql).all(...params);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to fetch products.' });
  }
});

// GET /api/products/:id (public)
router.get('/:id', (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, error: 'Invalid product ID.' });
  }

  try {
    const product = db
      .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
      .get(id);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to fetch product details.' });
  }
});

// POST /api/products (Admin only)
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const parsed = createProductSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const data = parsed.data;
  const packSize = sanitizeText(data.pack_size ?? data.packSize);
  const stockCount = data.stock_count ?? data.stockCount ?? data.stock;
  const inStock = stockCount > 0 ? 1 : 0;
  const mrp = data.mrp ?? data.price;
  const rating = data.rating ?? 4.8;
  const reviews = data.reviews ?? 0;
  const image = sanitizeText(data.image ?? '') || DEFAULT_FALLBACK_IMAGE;

  try {
    const result = db
      .prepare(
        `INSERT INTO products (
          name, category, pack_size, price, mrp, rating, reviews,
          image, in_stock, stock_count, description
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.name,
        data.category,
        packSize,
        data.price,
        mrp,
        rating,
        reviews,
        image,
        inStock,
        stockCount,
        data.description
      );

    const created = db
      .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
      .get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: created,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to create product.' });
  }
});

// PUT /api/products/:id (Admin only)
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, error: 'Invalid product ID.' });
  }

  const parsed = updateProductSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const data = parsed.data;
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ success: false, error: 'Provide at least one field to update.' });
  }

  try {
    const existing = db
      .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
      .get(id);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }

    const nextName = data.name ?? existing.name;
    const nextCategory = data.category ?? existing.category;
    const nextPackSize = data.pack_size ?? data.packSize ?? existing.pack_size;
    const nextPrice = data.price ?? existing.price;
    const nextMrp = data.mrp ?? existing.mrp;
    const nextRating = data.rating ?? existing.rating;
    const nextReviews = data.reviews ?? existing.reviews;
    const nextImage = data.image ? data.image : existing.image;
    const nextDescription = data.description ?? existing.description;

    const incomingStock = data.stock_count ?? data.stockCount ?? data.stock;
    const nextStockCount = incomingStock !== undefined ? incomingStock : existing.stock_count;

    let nextInStock;
    if (incomingStock !== undefined) {
      nextInStock = nextStockCount > 0 ? 1 : 0;
    } else if (data.in_stock !== undefined) {
      nextInStock = data.in_stock ? 1 : 0;
    } else {
      nextInStock = existing.in_stock;
    }

    db.prepare(
      `UPDATE products
       SET name = ?, category = ?, pack_size = ?, price = ?, mrp = ?,
           rating = ?, reviews = ?, image = ?, in_stock = ?, stock_count = ?,
           description = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextName,
      nextCategory,
      nextPackSize,
      nextPrice,
      nextMrp,
      nextRating,
      nextReviews,
      nextImage,
      nextInStock,
      nextStockCount,
      nextDescription,
      id
    );

    const updated = db
      .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
      .get(id);

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updated,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to update product.' });
  }
});

// DELETE /api/products/:id (Admin only)
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, error: 'Invalid product ID.' });
  }

  try {
    const deleteTx = db.transaction((productId) => {
      const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
      if (!existing) {
        return { status: 404, error: 'Product not found.' };
      }

      const usedInOrder = db
        .prepare('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1')
        .get(productId);
      if (usedInOrder) {
        return {
          status: 409,
          error: 'Cannot delete this product because it appears in existing order history.',
        };
      }

      db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(productId);
      db.prepare('DELETE FROM products WHERE id = ?').run(productId);
      return { status: 200 };
    });

    const outcome = deleteTx(id);
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to delete product.' });
  }
});

export default router;
