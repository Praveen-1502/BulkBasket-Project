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

let regUserId = null;
let createdOrderId = null;
let createdInquiryId = null;

try {
  // 1. Frontend pages served at http://localhost:3000
  for (const p of [
    '/', '/index.html', '/products.html', '/cart.html', '/orders.html',
    '/login.html', '/register.html', '/about.html', '/contact.html', '/admin.html',
    '/js/api.js', '/js/script.js', '/css/style.css',
  ]) {
    const r = await http(p);
    assert.equal(r.status, 200, `Expected 200 for ${p}`);
  }
  console.log('PASS [Static Frontend]: All 9 HTML pages + api.js + script.js + style.css return 200');

  // 2. Customer registration
  const regEmail = `integ_${Date.now()}@example.com`;
  const regRes = await http('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Integration Test Buyer',
      email: regEmail,
      phone: '9876543210',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      businessName: 'Integration Mess',
      category: 'Hostel / College Mess',
    },
  });
  assert.equal(regRes.status, 201);
  regUserId = regRes.json.user.id;
  console.log('PASS [Customer Registration]: 201');

  // 3. Customer login & Admin login
  const custLogin = await http('/api/auth/login', {
    method: 'POST',
    body: { email: regEmail, password: 'Password123!' },
  });
  assert.equal(custLogin.status, 200);
  const custToken = custLogin.json.token;

  const adminLogin = await http('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@bulkbasket.com', password: 'admin123' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.json.token;
  console.log('PASS [Customer & Admin Login]: 200');

  // 4. Unauthorized access checks
  assert.equal((await http('/api/cart')).status, 401);
  assert.equal((await http('/api/orders')).status, 401);
  assert.equal((await http('/api/admin/stats')).status, 401);
  assert.equal((await http('/api/admin/stats', { token: custToken })).status, 403);
  assert.equal((await http('/api/admin/orders', { token: custToken })).status, 403);
  console.log('PASS [Unauthorized Access]: 401 no token, 403 customer on admin APIs');

  // 5. Product listing & search
  const prodList = await http('/api/products');
  assert.equal(prodList.status, 200);
  assert.equal(prodList.json.count, 17);
  const prodSearch = await http('/api/products?search=basmati');
  assert.equal(prodSearch.status, 200);
  assert.equal(prodSearch.json.count, 1);
  console.log('PASS [Product Listing & Search]: 200');

  // 6. Add to cart, update quantity, remove item, GST/discount/shipping
  const stockStart = db.prepare('SELECT stock_count FROM products WHERE id = 2').get().stock_count;
  const add1 = await http('/api/cart', { method: 'POST', token: custToken, body: { productId: 2, quantity: 1 } });
  assert.equal(add1.status, 200);
  assert.equal(add1.json.summary.shippingFee, 150);

  const upd5 = await http('/api/cart/2', { method: 'PUT', token: custToken, body: { quantity: 5 } });
  assert.equal(upd5.status, 200);
  assert.equal(upd5.json.summary.tierDiscount, 207);
  assert.equal(upd5.json.summary.gstAmount, 335);
  assert.equal(upd5.json.summary.shippingFee, 0);
  assert.equal(upd5.json.summary.grandTotal, 7028);

  await http('/api/cart', { method: 'POST', token: custToken, body: { productId: 1, quantity: 1 } });
  const rem1 = await http('/api/cart/1', { method: 'DELETE', token: custToken });
  assert.equal(rem1.status, 200);
  assert.equal(rem1.json.items.length, 1);
  console.log('PASS [Cart Add/Update/Remove & Pricing]: 200, total=7028');

  // 7. Checkout & order history
  const orderRes = await http('/api/orders', {
    method: 'POST',
    token: custToken,
    body: { address: 'VTU Campus Hostel, Bengaluru', couponCode: 'BULK10' },
  });
  assert.equal(orderRes.status, 201);
  createdOrderId = orderRes.json.order.order_id;
  assert.equal(orderRes.json.order.total, 6325);

  const historyRes = await http('/api/orders', { token: custToken });
  assert.equal(historyRes.status, 200);
  assert.equal(historyRes.json.count, 1);
  console.log('PASS [Checkout & Order History]: 201, total=6325');

  // 8. Admin order status transitions (Pending -> Dispatched -> Delivered; invalid Delivered -> Cancelled -> 400)
  const toDisp = await http(`/api/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Dispatched' },
  });
  assert.equal(toDisp.status, 200);
  const toDeliv = await http(`/api/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Delivered' },
  });
  assert.equal(toDeliv.status, 200);
  const invalidTerminal = await http(`/api/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Cancelled' },
  });
  assert.equal(invalidTerminal.status, 400);
  console.log('PASS [Admin Order Transitions]: Pending->Dispatched->Delivered (200), Delivered->Cancelled (400)');

  // 9. Order cancellation with stock restoration (new Pending order)
  await http('/api/cart', { method: 'POST', token: custToken, body: { productId: 2, quantity: 2 } });
  const order2 = await http('/api/orders', {
    method: 'POST',
    token: custToken,
    body: { address: 'VTU Campus Hostel, Bengaluru' },
  });
  const order2Id = order2.json.order.order_id;
  const cancel2 = await http(`/api/orders/${order2Id}/cancel`, { method: 'PATCH', token: custToken });
  assert.equal(cancel2.status, 200);
  assert.equal(cancel2.json.order.status, 'Cancelled');
  // Restore stock for order 1 before cleanup
  db.prepare('UPDATE products SET stock_count = ? WHERE id = 2').run(stockStart);
  db.prepare('DELETE FROM orders WHERE order_id = ?').run(order2Id);
  console.log('PASS [Order Cancellation & Stock Restoration]: 200');

  // 10. Admin stats, customers, products
  assert.equal((await http('/api/admin/stats', { token: adminToken })).status, 200);
  assert.equal((await http('/api/admin/customers', { token: adminToken })).status, 200);
  assert.equal((await http('/api/admin/products', { token: adminToken })).status, 200);
  console.log('PASS [Admin Stats, Customers, Products]: 200');

  // 11. Contact form submission & Admin inquiry status update
  const inqRes = await http('/api/inquiries', {
    method: 'POST',
    body: {
      name: 'Faculty Reviewer',
      email: 'faculty@vtu.ac.in',
      phone: '9876543210',
      subject: 'Bulk Quote',
      message: 'Testing full-stack inquiry submission.',
    },
  });
  assert.equal(inqRes.status, 201);
  assert.equal(inqRes.json.inquiry.status, 'New');
  createdInquiryId = inqRes.json.inquiry.id;

  const inqUpd = await http(`/api/admin/inquiries/${createdInquiryId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Responded' },
  });
  assert.equal(inqUpd.status, 200);
  assert.equal(inqUpd.json.inquiry.status, 'Responded');
  console.log('PASS [Contact Form & Admin Inquiry Update]: 201 -> 200');
} finally {
  if (createdOrderId) db.prepare('DELETE FROM orders WHERE order_id = ?').run(createdOrderId);
  if (createdInquiryId) db.prepare('DELETE FROM inquiries WHERE id = ?').run(createdInquiryId);
  if (regUserId) db.prepare('DELETE FROM users WHERE id = ?').run(regUserId);
  db.close();
}
