import express from 'express';
import { z } from 'zod';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const GST_RATE = 0.05;
const SHIPPING_FEE = 150;
const FREE_SHIPPING_THRESHOLD = 2000;

function sanitizeText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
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

function generateUniqueOrderId() {
  const checkStmt = db.prepare('SELECT 1 FROM orders WHERE order_id = ? LIMIT 1');
  for (let i = 0; i < 15; i++) {
    const candidate = `BB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!checkStmt.get(candidate)) {
      return candidate;
    }
  }
  return `BB-2026-${Date.now().toString().slice(-6)}`;
}

function formatOrderWithItems(orderRow) {
  if (!orderRow) return null;
  const items = db
    .prepare(
      `SELECT id, order_id, product_id, name, pack_size, price, quantity
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(orderRow.order_id);

  return {
    ...orderRow,
    items,
  };
}

const createOrderSchema = z.object({
  address: z
    .string({ required_error: 'Delivery address is required.' })
    .transform(sanitizeText)
    .refine((v) => v.length >= 5 && v.length <= 300, {
      message: 'Delivery address must be between 5 and 300 characters.',
    }),
  slot: z
    .string()
    .transform(sanitizeText)
    .optional(),
  payment: z
    .string()
    .transform(sanitizeText)
    .optional(),
  customer: z
    .string()
    .transform(sanitizeText)
    .optional(),
  phone: z
    .string()
    .transform(sanitizeText)
    .optional(),
  gstin: z
    .string()
    .transform((v) => sanitizeText(v).toUpperCase())
    .optional(),
  couponCode: z
    .string()
    .transform((v) => sanitizeText(v).toUpperCase())
    .optional(),
});

// Protect all order routes
router.use(requireAuth);

// POST /api/orders
router.post('/', (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const input = parsed.data;
  const couponCode = input.couponCode || null;
  if (couponCode && couponCode !== 'BULK10' && couponCode !== 'BULK500') {
    return res.status(400).json({
      success: false,
      error: "Invalid coupon code. Supported codes: 'BULK10' or 'BULK500'.",
    });
  }

  try {
    const placeOrderTx = db.transaction((user) => {
      const cartRows = db
        .prepare(
          `SELECT
             c.product_id,
             c.quantity,
             p.name,
             p.pack_size,
             p.price,
             p.in_stock,
             p.stock_count
           FROM cart_items c
           INNER JOIN products p ON p.id = c.product_id
           WHERE c.user_id = ?
           ORDER BY p.id ASC`
        )
        .all(user.id);

      if (cartRows.length === 0) {
        return { status: 400, error: 'Your cart is empty.' };
      }

      let subtotal = 0;
      let tierDiscount = 0;
      let itemsCount = 0;

      for (const item of cartRows) {
        if (item.in_stock === 0 || item.stock_count < item.quantity) {
          return {
            status: 400,
            error: `Insufficient stock for ${item.name}. Available: ${item.stock_count}.`,
          };
        }
        const lineGross = item.price * item.quantity;
        subtotal += lineGross;
        const pct = getTierDiscountPercent(item.quantity);
        if (pct > 0) {
          tierDiscount += Math.round(lineGross * (pct / 100));
        }
        itemsCount += item.quantity;
      }

      const afterTier = Math.max(0, subtotal - tierDiscount);
      let couponDiscount = 0;
      if (couponCode === 'BULK10') {
        couponDiscount = Math.round(afterTier * 0.1);
      } else if (couponCode === 'BULK500') {
        couponDiscount = Math.min(500, afterTier);
      }

      const taxableAmount = Math.max(0, afterTier - couponDiscount);
      const gstAmount = Math.round(taxableAmount * GST_RATE);
      const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
      const total = Math.max(0, taxableAmount + gstAmount + shippingFee);

      const orderId = generateUniqueOrderId();
      const orderDate = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const customerName =
        input.customer ||
        (user.businessName ? `${user.businessName} (${user.name})` : user.name);
      const phone = input.phone || user.phone;
      const gstin = input.gstin !== undefined ? input.gstin : user.gstin || '';
      const slot = input.slot || 'Standard Commercial Dispatch';
      const payment = input.payment || 'UPI / Business';

      db.prepare(
        `INSERT INTO orders (
          order_id, user_id, customer, email, phone, gstin, address, slot, order_date,
          items_count, subtotal, tier_discount, coupon_code, coupon_discount,
          gst_amount, shipping_fee, total, status, payment
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
      ).run(
        orderId,
        user.id,
        customerName,
        user.email,
        phone,
        gstin,
        input.address,
        slot,
        orderDate,
        itemsCount,
        subtotal,
        tierDiscount,
        couponCode,
        couponDiscount,
        gstAmount,
        shippingFee,
        total,
        payment
      );

      const insertItemStmt = db.prepare(
        `INSERT INTO order_items (order_id, product_id, name, pack_size, price, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      const deductStockStmt = db.prepare(
        `UPDATE products
         SET stock_count = stock_count - ?,
             in_stock = CASE WHEN stock_count - ? > 0 THEN 1 ELSE 0 END,
             updated_at = datetime('now')
         WHERE id = ?`
      );

      for (const item of cartRows) {
        insertItemStmt.run(
          orderId,
          item.product_id,
          item.name,
          item.pack_size,
          item.price,
          item.quantity
        );
        deductStockStmt.run(item.quantity, item.quantity, item.product_id);
      }

      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(user.id);

      const createdOrder = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
      return { status: 201, order: formatOrderWithItems(createdOrder) };
    });

    const outcome = placeOrderTx(req.user);
    if (outcome.status !== 201) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    return res.status(201).json({
      success: true,
      message: `Order ${outcome.order.order_id} placed successfully.`,
      order: outcome.order,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to place order.' });
  }
});

// GET /api/orders
router.get('/', (req, res) => {
  try {
    const rows = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
      .all(req.user.id);

    const orders = rows.map(formatOrderWithItems);
    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to fetch orders.' });
  }
});

// GET /api/orders/:orderId
router.get('/:orderId', (req, res) => {
  const orderId = sanitizeText(req.params.orderId);
  if (!orderId) {
    return res.status(400).json({ success: false, error: 'Invalid order ID.' });
  }

  try {
    const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    if (order.user_id !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, error: 'Access denied for this order.' });
    }

    return res.status(200).json({
      success: true,
      order: formatOrderWithItems(order),
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to fetch order details.' });
  }
});

// PATCH /api/orders/:orderId/cancel
router.patch('/:orderId/cancel', (req, res) => {
  const orderId = sanitizeText(req.params.orderId);
  if (!orderId) {
    return res.status(400).json({ success: false, error: 'Invalid order ID.' });
  }

  try {
    const cancelTx = db.transaction((id, user) => {
      const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(id);
      if (!order) {
        return { status: 404, error: 'Order not found.' };
      }

      if (order.user_id !== user.id && user.role !== 'Admin') {
        return { status: 403, error: 'Access denied for this order.' };
      }

      if (order.status !== 'Pending') {
        return {
          status: 400,
          error: `Order cannot be cancelled because its status is '${order.status}'.`,
        };
      }

      const upd = db
        .prepare("UPDATE orders SET status = 'Cancelled' WHERE order_id = ? AND status = 'Pending'")
        .run(id);

      if (upd.changes === 0) {
        return { status: 400, error: 'Order could not be cancelled.' };
      }

      const items = db
        .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
        .all(id);

      const restoreStmt = db.prepare(
        `UPDATE products
         SET stock_count = stock_count + ?,
             in_stock = 1,
             updated_at = datetime('now')
         WHERE id = ?`
      );

      for (const item of items) {
        if (item.product_id) {
          restoreStmt.run(item.quantity, item.product_id);
        }
      }

      const updatedOrder = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(id);
      return { status: 200, order: formatOrderWithItems(updatedOrder) };
    });

    const outcome = cancelTx(orderId, req.user);
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    return res.status(200).json({
      success: true,
      message: `Order ${orderId} cancelled and stock restored.`,
      order: outcome.order,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to cancel order.' });
  }
});

export default router;
