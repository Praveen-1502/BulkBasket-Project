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
    inquiries: db.prepare('SELECT COUNT(*) AS c FROM inquiries').get().c,
  };
}

let tempOrderId = null;
let tempInquiryId = null;
let buyerId = null;

try {
  console.log('COUNTS_BEFORE:', JSON.stringify(getCounts()));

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

  // 1. Admin endpoints reject unauthenticated (401) and customer (403)
  for (const ep of [
    '/api/admin/stats',
    '/api/admin/orders',
    '/api/admin/customers',
    '/api/admin/products',
    '/api/admin/inquiries',
  ]) {
    assert.equal((await http(ep)).status, 401);
    assert.equal((await http(ep, { token: buyerToken })).status, 403);
  }
  assert.equal(
    (await http('/api/admin/orders/BB-2026-9044/status', { method: 'PATCH', body: { status: 'Dispatched' }, token: buyerToken })).status,
    403
  );
  assert.equal(
    (await http('/api/admin/inquiries/1', { method: 'PATCH', body: { status: 'Responded' }, token: buyerToken })).status,
    403
  );
  console.log('PASS [Admin route security]: 401 unauthenticated, 403 customer');

  // 2. GET /api/admin/stats
  const statsRes = await http('/api/admin/stats', { token: adminToken });
  assert.equal(statsRes.status, 200);
  assert.equal(statsRes.json.stats.totalOrders, 4);
  assert.equal(statsRes.json.stats.totalProducts, 17);
  assert.equal(statsRes.json.stats.totalCustomers, 1);
  assert.equal(statsRes.json.stats.pendingOrders, 1);
  assert.equal(statsRes.json.stats.deliveredOrders, 2);
  console.log('PASS [GET /api/admin/stats]:', JSON.stringify(statsRes.json.stats));

  // 3. GET /api/admin/orders & status filter
  const allOrders = await http('/api/admin/orders', { token: adminToken });
  assert.equal(allOrders.status, 200);
  assert.equal(allOrders.json.count, 4);
  assert(Array.isArray(allOrders.json.orders[0].items));

  const pendingOrders = await http('/api/admin/orders?status=Pending', { token: adminToken });
  assert.equal(pendingOrders.status, 200);
  assert.equal(pendingOrders.json.count, 1);
  console.log('PASS [GET /api/admin/orders]: all=4, Pending=1');

  // 4. PATCH /api/admin/orders/:orderId/status + stock restoration
  const stockStart = db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count;
  await http('/api/cart', { method: 'POST', token: buyerToken, body: { productId: 2, quantity: 3 } });
  const orderRes = await http('/api/orders', {
    method: 'POST',
    token: buyerToken,
    body: { address: 'Admin Test Address, Bengaluru' },
  });
  assert.equal(orderRes.status, 201);
  tempOrderId = orderRes.json.order.order_id;
  assert.equal(db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count, stockStart - 3);

  const badStatus = await http(`/api/admin/orders/${tempOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Shipped' },
  });
  assert.equal(badStatus.status, 400);

  const dispRes = await http(`/api/admin/orders/${tempOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Dispatched' },
  });
  assert.equal(dispRes.status, 200);
  assert.equal(dispRes.json.order.status, 'Dispatched');

  const cancelRes = await http(`/api/admin/orders/${tempOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Cancelled' },
  });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.json.order.status, 'Cancelled');
  assert.equal(db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count, stockStart);
  console.log(`PASS [PATCH /api/admin/orders/:orderId/status]: Dispatched -> Cancelled restored stock to ${stockStart}`);

  // 5. GET /api/admin/customers & GET /api/admin/products
  const custRes = await http('/api/admin/customers', { token: adminToken });
  assert.equal(custRes.status, 200);
  assert.equal(custRes.json.count, 1);
  assert(!('password_hash' in custRes.json.customers[0]));
  console.log('PASS [GET /api/admin/customers]: count=1, no password_hash');

  const prodRes = await http('/api/admin/products', { token: adminToken });
  assert.equal(prodRes.status, 200);
  assert.equal(prodRes.json.count, 17);
  console.log('PASS [GET /api/admin/products]: count=17');

  // 6. Inquiries API: POST /api/inquiries, GET /api/admin/inquiries, PATCH /api/admin/inquiries/:id
  const badInq = await http('/api/inquiries', { method: 'POST', body: { name: 'A' } });
  assert.equal(badInq.status, 400);

  const createInq = await http('/api/inquiries', {
    method: 'POST',
    body: {
      name: 'Test Kitchen',
      email: 'kitchen@example.com',
      phone: '9876543210',
      subject: 'Bulk Rice Quote',
      message: 'Need monthly quote for 500kg Basmati rice.',
    },
  });
  assert.equal(createInq.status, 201);
  tempInquiryId = createInq.json.inquiry.id;

  const listInq = await http('/api/admin/inquiries', { token: adminToken });
  assert.equal(listInq.status, 200);
  assert(listInq.json.inquiries.some((i) => i.id === tempInquiryId));

  const updInq = await http(`/api/admin/inquiries/${tempInquiryId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Responded' },
  });
  assert.equal(updInq.status, 200);
  assert.equal(updInq.json.inquiry.status, 'Responded');
  console.log('PASS [Inquiries API]: POST (201) -> GET (200) -> PATCH Responded (200)');

  // 7. Existing APIs still work
  assert.equal((await http('/api/health')).status, 200);
  assert.equal((await http('/api/products')).status, 200);
  console.log('PASS [Existing /api/health & /api/products]: 200');
} finally {
  if (tempOrderId) db.prepare('DELETE FROM orders WHERE order_id = ?').run(tempOrderId);
  if (tempInquiryId) db.prepare('DELETE FROM inquiries WHERE id = ?').run(tempInquiryId);
  if (buyerId) db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(buyerId);
  console.log('COUNTS_AFTER:', JSON.stringify(getCounts()));
  db.close();
}
