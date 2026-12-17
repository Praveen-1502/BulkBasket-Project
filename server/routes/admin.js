import express from 'express';
import { z } from 'zod';
import db from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

const VALID_ORDER_STATUSES = ['Pending', 'Dispatched', 'Delivered', 'Cancelled'];
const ALLOWED_ORDER_TRANSITIONS = {
  Pending: ['Dispatched', 'Cancelled'],
  Dispatched: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};
const VALID_INQUIRY_STATUSES = ['New', 'Responded', 'Closed'];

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

function formatOrderWithItems(orderRow) {
  const items = db
    .prepare(
      `SELECT id, order_id, product_id, name, pack_size, price, quantity
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(orderRow.order_id);
  return { ...orderRow, items };
}

// Protect all admin routes
router.use(requireAuth, requireAdmin);

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  try {
    const totalRevenue =
      db.prepare("SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE status != 'Cancelled'").get().total;
    const totalOrders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
    const pendingOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Pending'").get().c;
    const dispatchedOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Dispatched'").get().c;
    const deliveredOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Delivered'").get().c;
    const cancelledOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Cancelled'").get().c;
    const totalCustomers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'Wholesale Buyer'").get().c;
    const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
    const lowStockProducts = db
      .prepare('SELECT id, name, category, stock_count, in_stock FROM products WHERE stock_count <= 15 ORDER BY stock_count ASC')
      .all();

    return res.status(200).json({
      success: true,
      stats: {
        totalRevenue,
        totalOrders,
        pendingOrders,
        dispatchedOrders,
        deliveredOrders,
        cancelledOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
      },
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load admin statistics.' });
  }
});

// GET /api/admin/orders
router.get('/orders', (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (status && status !== 'All' && !VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid order status filter.' });
    }

    const rows =
      status && status !== 'All'
        ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC').all(status)
        : db.prepare('SELECT * FROM orders ORDER BY id DESC').all();

    const orders = rows.map(formatOrderWithItems);
    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load orders.' });
  }
});

const updateStatusSchema = z.object({
  status: z.enum(['Pending', 'Dispatched', 'Delivered', 'Cancelled'], {
    errorMap: () => ({ message: 'Status must be Pending, Dispatched, Delivered, or Cancelled.' }),
  }),
});

// PATCH /api/admin/orders/:orderId/status
router.patch('/orders/:orderId/status', (req, res) => {
  const orderId = String(req.params.orderId ?? '').trim();
  if (!orderId) {
    return res.status(400).json({ success: false, error: 'Invalid order ID.' });
  }

  const parsed = updateStatusSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  const newStatus = parsed.data.status;

  try {
    const updateTx = db.transaction((id, targetStatus) => {
      const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(id);
      if (!order) {
        return { status: 404, error: 'Order not found.' };
      }

      const prevStatus = order.status;
      if (prevStatus === targetStatus) {
        return { status: 200, order: formatOrderWithItems(order) };
      }

      const allowedNext = ALLOWED_ORDER_TRANSITIONS[prevStatus] || [];
      if (!allowedNext.includes(targetStatus)) {
        return {
          status: 400,
          error: `Invalid status transition from '${prevStatus}' to '${targetStatus}'.`,
        };
      }

      const items = db
        .prepare('SELECT product_id, name, quantity FROM order_items WHERE order_id = ?')
        .all(id);

      // Restore stock once when transitioning to Cancelled inside the transaction
      if (targetStatus === 'Cancelled') {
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
      }

      db.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(targetStatus, id);
      const updated = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(id);
      return { status: 200, order: formatOrderWithItems(updated) };
    });

    const outcome = updateTx(orderId, newStatus);
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ success: false, error: outcome.error });
    }

    return res.status(200).json({
      success: true,
      message: `Order ${orderId} status updated to ${newStatus}.`,
      order: outcome.order,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to update order status.' });
  }
});

// GET /api/admin/customers
router.get('/customers', (req, res) => {
  try {
    const customers = db
      .prepare(
        `SELECT
           u.id,
           u.name,
           u.email,
           u.phone,
           u.business_name,
           u.category,
           u.gstin,
           u.role,
           u.created_at,
           COUNT(CASE WHEN o.status != 'Cancelled' THEN 1 END) AS order_count,
           COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total ELSE 0 END), 0) AS total_spent
         FROM users u
         LEFT JOIN orders o ON (o.user_id = u.id OR LOWER(o.email) = LOWER(u.email))
         WHERE u.role = 'Wholesale Buyer'
         GROUP BY u.id
         ORDER BY u.id DESC`
      )
      .all();

    return res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load customers.' });
  }
});

// GET /api/admin/products
router.get('/products', (req, res) => {
  try {
    const products = db
      .prepare(
        `SELECT id, name, category, pack_size, price, mrp, rating, reviews,
                image, in_stock, stock_count, description, created_at, updated_at
         FROM products
         ORDER BY id DESC`
      )
      .all();

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load products.' });
  }
});

// GET /api/admin/inquiries
router.get('/inquiries', (req, res) => {
  try {
    const inquiries = db
      .prepare('SELECT id, name, email, phone, subject, message, status, created_at FROM inquiries ORDER BY id DESC')
      .all();

    return res.status(200).json({
      success: true,
      count: inquiries.length,
      inquiries,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load inquiries.' });
  }
});

const updateInquirySchema = z.object({
  status: z.enum(VALID_INQUIRY_STATUSES, {
    errorMap: () => ({ message: 'Status must be New, Responded, or Closed.' }),
  }),
});

// PATCH /api/admin/inquiries/:id
router.patch('/inquiries/:id', (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, error: 'Invalid inquiry ID.' });
  }

  const parsed = updateInquirySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json(formatZodError(parsed.error));
  }

  try {
    const existing = db.prepare('SELECT id FROM inquiries WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Inquiry not found.' });
    }

    db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(parsed.data.status, id);
    const updated = db
      .prepare('SELECT id, name, email, phone, subject, message, status, created_at FROM inquiries WHERE id = ?')
      .get(id);

    return res.status(200).json({
      success: true,
      message: `Inquiry #${id} marked as ${parsed.data.status}.`,
      inquiry: updated,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to update inquiry.' });
  }
});

export default router;
