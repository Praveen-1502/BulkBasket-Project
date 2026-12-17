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

let tempProductId = null;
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

  // 1. Missing auth token -> 401
  for (const [label, fn] of [
    ['GET /api/cart no token', () => http('/api/cart')],
    ['POST /api/cart no token', () => http('/api/cart', { method: 'POST', body: { productId: 1, quantity: 1 } })],
    ['PUT /api/cart/1 no token', () => http('/api/cart/1', { method: 'PUT', body: { quantity: 2 } })],
    ['DELETE /api/cart/1 no token', () => http('/api/cart/1', { method: 'DELETE' })],
    ['DELETE /api/cart no token', () => http('/api/cart', { method: 'DELETE' })],
  ]) {
    const r = await fn();
    assert.equal(r.status, 401);
    console.log(`PASS [${label}]: 401`);
  }

  // 2. Fetch empty cart
  const emptyCart = await http('/api/cart', { token: buyerToken });
  assert.equal(emptyCart.status, 200);
  assert.equal(emptyCart.json.items.length, 0);
  assert.equal(emptyCart.json.summary.grandTotal, 0);
  assert.equal(emptyCart.json.summary.shippingFee, 0);
  console.log('PASS [Fetch empty cart]: 200, items=0, grandTotal=0');

  // 3. Add product (id=2, Classic Sona Masoori Rice, price=1380, qty=1 -> shipping=150)
  const add1 = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 2, quantity: 1 },
  });
  assert.equal(add1.status, 200);
  assert.equal(add1.json.items.length, 1);
  assert.equal(add1.json.items[0].quantity, 1);
  assert.equal(add1.json.summary.subtotal, 1380);
  assert.equal(add1.json.summary.tierDiscount, 0);
  assert.equal(add1.json.summary.gstAmount, 69);
  assert.equal(add1.json.summary.shippingFee, 150);
  assert.equal(add1.json.summary.grandTotal, 1599);

  const dbRow1 = db
    .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = 2')
    .get(buyerId);
  assert.equal(dbRow1.quantity, 1);
  console.log('PASS [Add product qty=1]: subtotal=1380, discount=0, gst=69, shipping=150, total=1599');

  // 4. Add same product again (qty=4 -> total qty=5 -> 3% discount, free shipping)
  const add2 = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 2, quantity: 4 },
  });
  assert.equal(add2.status, 200);
  assert.equal(add2.json.items[0].quantity, 5);
  assert.equal(add2.json.items[0].discount_percent, 3);
  assert.equal(add2.json.summary.subtotal, 6900);
  assert.equal(add2.json.summary.tierDiscount, 207);
  assert.equal(add2.json.summary.taxableAmount, 6693);
  assert.equal(add2.json.summary.gstAmount, 335);
  assert.equal(add2.json.summary.shippingFee, 0);
  assert.equal(add2.json.summary.grandTotal, 7028);

  const dbRow2 = db
    .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = 2')
    .get(buyerId);
  assert.equal(dbRow2.quantity, 5);
  console.log('PASS [Increment to qty=5 (3% tier)]: subtotal=6900, discount=207, gst=335, shipping=0, total=7028');

  // 5. Update quantity to 10 (7% tier discount)
  const upd10 = await http('/api/cart/2', {
    method: 'PUT',
    token: buyerToken,
    body: { quantity: 10 },
  });
  assert.equal(upd10.status, 200);
  assert.equal(upd10.json.items[0].quantity, 10);
  assert.equal(upd10.json.items[0].discount_percent, 7);
  assert.equal(upd10.json.summary.subtotal, 13800);
  assert.equal(upd10.json.summary.tierDiscount, 966);
  assert.equal(upd10.json.summary.taxableAmount, 12834);
  assert.equal(upd10.json.summary.gstAmount, 642);
  assert.equal(upd10.json.summary.shippingFee, 0);
  assert.equal(upd10.json.summary.grandTotal, 13476);
  console.log('PASS [Update qty=10 (7% tier)]: subtotal=13800, discount=966, gst=642, shipping=0, total=13476');

  // 6. Update quantity to 0 -> removes item
  const upd0 = await http('/api/cart/2', {
    method: 'PUT',
    token: buyerToken,
    body: { quantity: 0 },
  });
  assert.equal(upd0.status, 200);
  assert.equal(upd0.json.items.length, 0);
  console.log('PASS [PUT /api/cart/2 quantity=0]: removed item cleanly');

  // 7. Invalid product IDs
  const badProdPost = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 999999, quantity: 1 },
  });
  assert.equal(badProdPost.status, 404);
  const badProdPut = await http('/api/cart/abc', {
    method: 'PUT',
    token: buyerToken,
    body: { quantity: 1 },
  });
  assert.equal(badProdPut.status, 400);
  const badProdDel = await http('/api/cart/abc', { method: 'DELETE', token: buyerToken });
  assert.equal(badProdDel.status, 400);
  console.log('PASS [Invalid product IDs]: 404 / 400 / 400');

  // 8. Negative & invalid quantities
  const negPost = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 2, quantity: -1 },
  });
  assert.equal(negPost.status, 400);
  const negPut = await http('/api/cart/2', {
    method: 'PUT',
    token: buyerToken,
    body: { quantity: -2 },
  });
  assert.equal(negPut.status, 400);
  console.log('PASS [Negative quantities]: 400 / 400');

  // 9. Quantity exceeding available stock
  const overPost = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 2, quantity: 9999 },
  });
  assert.equal(overPost.status, 400);
  console.log('PASS [Exceeding stock on POST]: 400', overPost.json.error);

  // 10. Unavailable (out-of-stock) product blocked
  const tempProd = await http('/api/products', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Temp Out Of Stock Item',
      category: 'Rice',
      pack_size: '10 kg',
      price: 500,
      stock_count: 0,
      description: 'Temporary out of stock test item.',
    },
  });
  assert.equal(tempProd.status, 201);
  tempProductId = tempProd.json.product.id;

  const outOfStockAdd = await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: tempProductId, quantity: 1 },
  });
  assert.equal(outOfStockAdd.status, 400);
  console.log('PASS [Out-of-stock product rejected]: 400', outOfStockAdd.json.error);

  await http(`/api/products/${tempProductId}`, { method: 'DELETE', token: adminToken });
  tempProductId = null;

  // 11. User isolation
  await http('/api/cart', {
    method: 'POST',
    token: buyerToken,
    body: { productId: 1, quantity: 2 },
  });
  const adminCart = await http('/api/cart', { token: adminToken });
  assert.equal(adminCart.status, 200);
  assert.equal(adminCart.json.items.length, 0);

  const adminDelBuyerItem = await http('/api/cart/1', { method: 'DELETE', token: adminToken });
  assert.equal(adminDelBuyerItem.status, 404);
  console.log('PASS [User isolation]: admin cannot see or delete buyer cart items');

  // 12. Remove individual product
  const delOne = await http('/api/cart/1', { method: 'DELETE', token: buyerToken });
  assert.equal(delOne.status, 200);
  assert.equal(delOne.json.items.length, 0);
  console.log('PASS [DELETE /api/cart/1]: removed individual item');

  // 13. Clear entire cart
  await http('/api/cart', { method: 'POST', token: buyerToken, body: { productId: 1, quantity: 1 } });
  await http('/api/cart', { method: 'POST', token: buyerToken, body: { productId: 2, quantity: 2 } });
  const clearRes = await http('/api/cart', { method: 'DELETE', token: buyerToken });
  assert.equal(clearRes.status, 200);
  assert.equal(clearRes.json.items.length, 0);
  assert.equal(clearRes.json.summary.grandTotal, 0);
  console.log('PASS [DELETE /api/cart]: cleared entire cart');

  // 14. Existing endpoints still work
  const healthRes = await http('/api/health');
  assert.equal(healthRes.status, 200);
  const prodsRes = await http('/api/products');
  assert.equal(prodsRes.status, 200);
  console.log('PASS [Existing /api/health & /api/products]: 200');

  console.log('COUNTS_AFTER:', JSON.stringify(getCounts()));
} finally {
  if (buyerId) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(buyerId);
  }
  if (tempProductId !== null) {
    db.prepare('DELETE FROM products WHERE id = ?').run(tempProductId);
  }
  db.close();
}
