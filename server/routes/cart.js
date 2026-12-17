import express from 'express';
import { z } from 'zod';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const GST_RATE = 0.05;
const SHIPPING_FEE = 150;
const FREE_SHIPPING_THRESHOLD = 2000;

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId ?? ''))) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function getTierDiscountPercent(quantity) {
  if (quantity >= 10) return 7;
  if (quantity >= 5) return 3;
  return 0;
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

function buildUserCartResponse(userId) {
  const rows = db
    .prepare(
      `SELECT
         c.product_id,
         c.quantity,
         p.name,
         p.category,
         p.pack_size,
         p.price,
         p.mrp,
         p.image,
         p.in_stock,
         p.stock_count
       FROM cart_items c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY p.id ASC`
    )
    .all(userId);

  let subtotal = 0;
  let tierDiscount = 0;
  let totalUnits = 0;

  const items = rows.map((row) => {
    const lineSubtotal = row.price * row.quantity;
    const discountPercent = getTierDiscountPercent(row.quantity);
    const lineDiscount =
      discountPercent > 0 ? Math.round(lineSubtotal * (discountPercent / 100)) : 0;
    const lineTotal = lineSubtotal - lineDiscount;

    subtotal += lineSubtotal;
    tierDiscount += lineDiscount;
    totalUnits += row.quantity;

    return {
      product_id: row.product_id,
      name: row.name,
      category: row.category,
      pack_size: row.pack_size,
      image: row.image,
      price: row.price,
      mrp: row.mrp,
      quantity: row.quantity,
      in_stock: row.in_stock,
      stock_count: row.stock_count,
      discount_percent: discountPercent,
      line_subtotal: lineSubtotal,
      line_discount: lineDiscount,
      line_total: lineTotal,
    };
  });

  const taxableAmount = Math.max(0, subtotal - tierDiscount);
  const gstAmount = Math.round(taxableAmount * GST_RATE);
  const shippingFee =
    items.length === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const grandTotal = Math.max(0, taxableAmount + gstAmount + shippingFee);

  return {
    items,
    summary: {
      itemCount: items.length,
      totalUnits,
      subtotal,
      tierDiscount,
      taxableAmount,
      gstRate: GST_RATE,
      gstAmount,
      shippingFee,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      grandTotal,
    },
  };
}

const addToCartSchema = z.object({
  productId: z
    .number({
      required_error: 'productId is required.',
      invalid_type_error: 'productId must be a positive integer.',
    })
    .int('productId must be an integer.')
    .positive('productId must be greater than 0.'),
  quantity: z
    .number({
      invalid_type_error: 'quantity must be a positive integer.',
    })
    .int('quantity must be an integer.')
    .positive('quantity must be at least 1.')
    .default(1),
});

const updateCartSchema = z.object({
  quantity: z
    .number({
      required_error: 'quantity is required.',
      invalid_type_error: 'quantity must be an integer >= 0.',
    })
    .int('quantity must be an integer.')
    .min(0, 'quantity cannot be negative.'),
});

// Protect all cart routes
router.use(requireAuth);

// GET /api/cart
router.get('/', (req, res) => {
  try {
    const cart = buildUserCartResponse(req.user.id);
    return res.status(200).json({
      success: true,
      ...cart,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load shopping cart.' });
  }
});

// POST /api/cart
router.post('/', (req, res) => {
  const rawBody = req.body ?? {};
  const normalizedBody = {
    productId: rawBody.productId ?? rawBody.product_id,
    quantity: rawBody.quantity === undefined ? 1 : rawBody.quantity,
  };

  const parsed = addToCartSchema.safeParse(normalizedBody);
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { productId, quantity } = parsed.data;

  try {
    const addTx = db.transaction((userId, pid, qty) => {
      const product = db
        .prepare('SELECT id, name, in_stock, stock_count FROM products WHERE id = ?')
        .get(pid);

      if (!product) {
        return { status: 404, error: 'Product not found.' };
      }

      if (product.in_stock === 0 || product.stock_count <= 0) {
        return { status: 400, error: `${product.name} is currently out of stock.` };
      }

      const existing = db
        .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
        .get(userId, pid);

      const nextQty = (existing ? existing.quantity : 0) + qty;
      if (nextQty > product.stock_count) {
        return {
          status: 400,
          error: `Only ${product.stock_count} packs of ${product.name} available in stock.`,
        };
      }

      db.prepare(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity`
      ).run(userId, pid, nextQty);

      return { status: 200, name: product.name, quantity: nextQty };
    });

    const outcome = addTx(req.user.id, productId, quantity);
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    const cart = buildUserCartResponse(req.user.id);
    return res.status(200).json({
      success: true,
      message: `${outcome.name} added to cart (quantity: ${outcome.quantity}).`,
      ...cart,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to add item to cart.' });
  }
});

// PUT /api/cart/:productId
router.put('/:productId', (req, res) => {
  const productId = parsePositiveId(req.params.productId);
  if (!productId) {
    return res.status(400).json({ success: false, error: 'Invalid product ID.' });
  }

  const parsed = updateCartSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const { quantity } = parsed.data;

  try {
    const updateTx = db.transaction((userId, pid, qty) => {
      if (qty === 0) {
        const del = db
          .prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?')
          .run(userId, pid);
        if (del.changes === 0) {
          return { status: 404, error: 'Item not found in cart.' };
        }
        return { status: 200, message: 'Item removed from cart.' };
      }

      const product = db
        .prepare('SELECT id, name, in_stock, stock_count FROM products WHERE id = ?')
        .get(pid);

      if (!product) {
        return { status: 404, error: 'Product not found.' };
      }

      if (product.in_stock === 0 || product.stock_count <= 0) {
        return { status: 400, error: `${product.name} is currently out of stock.` };
      }

      if (qty > product.stock_count) {
        return {
          status: 400,
          error: `Only ${product.stock_count} packs of ${product.name} available in stock.`,
        };
      }

      const existing = db
        .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
        .get(userId, pid);

      if (!existing) {
        return { status: 404, error: 'Item not found in cart.' };
      }

      db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
        qty,
        userId,
        pid
      );

      return { status: 200, message: `Updated ${product.name} quantity to ${qty}.` };
    });

    const outcome = updateTx(req.user.id, productId, quantity);
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    const cart = buildUserCartResponse(req.user.id);
    return res.status(200).json({
      success: true,
      message: outcome.message,
      ...cart,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to update cart item.' });
  }
});

// DELETE /api/cart/:productId
router.delete('/:productId', (req, res) => {
  const productId = parsePositiveId(req.params.productId);
  if (!productId) {
    return res.status(400).json({ success: false, error: 'Invalid product ID.' });
  }

  try {
    const del = db
      .prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?')
      .run(req.user.id, productId);

    if (del.changes === 0) {
      return res.status(404).json({ success: false, error: 'Item not found in cart.' });
    }

    const cart = buildUserCartResponse(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart.',
      ...cart,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to remove item from cart.' });
  }
});

// DELETE /api/cart
router.delete('/', (req, res) => {
  try {
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    const cart = buildUserCartResponse(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Cart cleared.',
      ...cart,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to clear cart.' });
  }
});

export default router;
