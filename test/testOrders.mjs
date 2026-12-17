import assert from 'node:assert/strict';
import path from 'node:path';
import Database from 'better-sqlite3';

const BASE = 'http://localhost:3000';
const db = new Database(path.resolve(process.cwd(), 'bulkbasket.db'));

async function http(urlPath, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text };
}

function getCounts() {
  return {
    products: db.prepare('SELECT COUNT(*) AS c FROM products').get().c,
    orders: db.prepare('SELECT COUNT(*) AS c FROM orders').get().c,
    order_items: db.prepare('SELECT COUNT(*) AS c FROM order_items').get().c,
    users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    cart_items: db.prepare('SELECT COUNT(*) AS c FROM cart_items').get().c,
  };
}

let createdOrderId = null;
let tempUserId = null;
let buyerId = null;

try {
  console.log('COUNTS_BEFORE:', JSON.stringify(getCounts()));

  // Login buyer & admin
  const buyerLogin = await http('/api/auth/login', {
    method: 'POST',
    body: { email: 'mess@apexhostel.com', password: 'buyer123' },
  });
  assert.equal(buyerLogin.status, 200);
  const buyerToken = buyerLogin.json.token;
  buyerId = buyerLogin.json.user.id;

  const adminLogin = await http('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@bulkbasket.com', password: 'admin123' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.json.token;

  // Register a second buyer for user isolation tests
  const reg2 = await http('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Isolation Test Buyer',
      email: `iso_${Date.now()}@example.com`,
      phone: '9876501234',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    },
  });
  assert.equal(reg2.status, 201);
  const buyer2Token = reg2.json.token;
  tempUserId = reg2.json.user.id;

  // 1. Unauthenticated requests -> 401
  for (const [label, fn] of [
    ['POST /api/orders no token', () => http('/api/orders', { method: 'POST', body: { address: 'Test Address 123' } })],
    ['GET /api/orders no token', () => http('/api/orders')],
    ['GET /api/orders/BB-2026-9044 no token', () => http('/api/orders/BB-2026-9044')],
    ['PATCH /api/orders/BB-2026-9044/cancel no token', () => http('/api/orders/BB-2026-9044/cancel', { method: 'PATCH' })],
  ]) {
    const r = await fn();
    assert.equal(r.status, 401);
    console.log(`PASS [${label}]: 401`);
  }

  // 2. Empty cart checkout -> 400
  const emptyCheckout = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: { address: 'Apex Hostel Block A, Bengaluru' },
  });
  assert.equal(emptyCheckout.status, 400);
  console.log('PASS [Empty cart checkout]: 400', emptyCheckout.json.error);

  // 3. Invalid address & invalid coupon -> 400
  const badAddr = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: { address: 'Hi' },
  });
  assert.equal(badAddr.status, 400);
  const badCoupon = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: { address: 'Apex Hostel Block A, Bengaluru', couponCode: 'FAKE99' },
  });
  assert.equal(badCoupon.status, 400);
  console.log('PASS [Invalid address & coupon]: 400 / 400');

  // 4. Add 5 packs of product 2 (price=1380, stock=120) to cart and place order with BULK10
  const stockBefore = db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count;
  const addCart = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 2, quantity: 5 },
  });
  assert.equal(addCart.status, 200);

  const placeRes = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: {
      address: 'Apex Hostel Block A, Bannerghatta Road, Bengaluru',
      slot: 'Tomorrow Morning',
      payment: 'UPI / Business',
      couponCode: 'BULK10',
    },
  });
  assert.equal(placeRes.status, 201, `Expected 201, got ${placeRes.status}: ${placeRes.text}`);
  createdOrderId = placeRes.json.order.order_id;
  assert(createdOrderId.startsWith('BB-2026-'));
  assert.equal(placeRes.json.order.status, 'Pending');
  assert.equal(placeRes.json.order.subtotal, 6900);
  assert.equal(placeRes.json.order.tier_discount, 207);
  assert.equal(placeRes.json.order.coupon_code, 'BULK10');
  assert.equal(placeRes.json.order.coupon_discount, 669);
  assert.equal(placeRes.json.order.gst_amount, 301);
  assert.equal(placeRes.json.order.shipping_fee, 0);
  assert.equal(placeRes.json.order.total, 6325);
  assert.equal(placeRes.json.order.items.length, 1);

  const stockAfterOrder = db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count;
  assert.equal(stockAfterOrder, stockBefore - 5);
  const cartAfterOrder = db.prepare('SELECT COUNT(*) AS c FROM cart_items WHERE user_id = ?').get(buyerId).c;
  assert.equal(cartAfterOrder, 0);
  console.log(`PASS [POST /api/orders]: 201 ${createdOrderId}, total=6325, stock ${stockBefore}->${stockAfterOrder}, cart cleared`);

  // 5. Duplicate order prevention
  const dupOrder = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: { address: 'Apex Hostel Block A, Bannerghatta Road, Bengaluru' },
  });
  assert.equal(dupOrder.status, 400);
  console.log('PASS [Duplicate order prevented]: 400', dupOrder.json.error);

  // 6. GET /api/orders
  const listRes = await http('/api/orders', { token: buyerToken });
  assert.equal(listRes.status, 200);
  assert(listRes.json.orders.some((o) => o.order_id === createdOrderId));
  console.log('PASS [GET /api/orders]: 200, count=' + listRes.json.count);

  // 7. GET /api/orders/:orderId & user isolation
  const detailRes = await http(`/api/orders/${createdOrderId}`, { token: buyerToken });
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.order.items.length, 1);

  const isoDetail = await http(`/api/orders/${createdOrderId}`, { token: buyer2Token });
  assert.equal(isoDetail.status, 403);

  const missingDetail = await http('/api/orders/BB-2026-0000', { token: buyerToken });
  assert.equal(missingDetail.status, 404);
  console.log('PASS [GET /api/orders/:orderId & isolation]: 200 / 403 / 404');

  // 8. PATCH /api/orders/:orderId/cancel
  const cancelRes = await http(`/api/orders/${createdOrderId}/cancel`, {
    method: 'PATCH',
    token: buyerToken,
  });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.json.order.status, 'Cancelled');
  const stockAfterCancel = db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count;
  assert.equal(stockAfterCancel, stockBefore);
  console.log(`PASS [PATCH /api/orders/:orderId/cancel]: 200, stock restored ${stockAfterOrder}->${stockAfterCancel}`);

  // 9. Cannot cancel already-cancelled or Delivered order
  const cancelAgain = await http(`/api/orders/${createdOrderId}/cancel`, {
    method: 'PATCH',
    token: buyerToken,
  });
  assert.equal(cancelAgain.status, 400);

  const cancelDelivered = await http('/api/orders/BB-2026-9041/cancel', {
    method: 'PATCH',
    token: adminToken,
  });
  assert.equal(cancelDelivered.status, 400);
  console.log('PASS [Cancel status guard]: 400 on Cancelled and Delivered orders');

  // 10. Existing endpoints still work
  assert.equal((await http('/api/health')).status, 200);
  assert.equal((await http('/api/products')).status, 200);
  console.log('PASS [Existing /api/health & /api/products]: 200');
} finally {
  if (createdOrderId) {
    db.prepare('DELETE FROM orders WHERE order_id = ?').run(createdOrderId);
  }
  if (tempUserId !== null) {
    db.prepare('DELETE FROM users WHERE id = ?').run(tempUserId);
  }
  if (buyerId !== null) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(buyerId);
  }
  console.log('COUNTS_AFTER:', JSON.stringify(getCounts()));
  db.close();
}
