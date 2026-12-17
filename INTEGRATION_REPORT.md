# BulkBasket – Full-Stack Integration Report

## 1. Files Created
- `INTEGRATION_PLAN.md` — Page-by-page frontend–backend integration plan.
- `js/api.js` — Shared frontend API & authentication helper (`apiRequest`, `isLoggedIn`, `isAdmin`, `getCurrentUser`, `setAuthSession`, `clearAuthSession`, `logout`, `showToast`, `showLoader`, `escapeHTML`, `updateNavbar`).
- `test/testIntegration.mjs` — End-to-end integration test suite covering registration, login, products, cart, checkout, order history, cancellation, admin transitions, stats, customers, inquiries, and unauthorized access.
- `INTEGRATION_REPORT.md` — This final report.

---

## 2. Files Modified
- `server/db.js` — Updated `inquiries.status` default from `'Open'` to `'New'`.
- `server/routes/inquiries.js` — Set newly created inquiries to `status = 'New'`.
- `server/routes/admin.js` — Enforced strict order status transitions (`Pending -> Dispatched | Cancelled`, `Dispatched -> Delivered | Cancelled`, `Delivered` & `Cancelled` terminal), removed uncancel/re-deduct logic, ensured single-pass transactional stock restoration on cancellation, and standardized inquiry statuses to `New`, `Responded`, `Closed`.
- `js/script.js` — Updated `addToCart()`, `createProductCardHTML()`, `openProductDetailModal()`, `openInvoiceModal()`, and navbar auth delegation to use `/api/*` and `js/api.js` while preserving all UI/toast/modal styling.
- `index.html`, `products.html`, `cart.html`, `orders.html`, `login.html`, `register.html`, `admin.html`, `contact.html`, `about.html` — Included `js/api.js` before `js/script.js` and replaced `localStorage` data calls with live `/api/*` calls.

---

## 3. Features Successfully Integrated (Per Page)
- **`index.html`:** Dynamically loads featured products from `GET /api/products`, shows loading spinner and error states, search navigates to `products.html?search=...`, Add to Cart calls `POST /api/cart` (or redirects to `login.html` if logged out).
- **`products.html`:** Loads products from `GET /api/products` with category filtering, live search, sorting (`price_asc`, `price_desc`, `name_asc`), loading spinner, empty state, and out-of-stock handling.
- **`cart.html`:** Fetches `GET /api/cart`, updates quantities (`PUT /api/cart/:productId`), removes items (`DELETE /api/cart/:productId`), clears cart (`DELETE /api/cart`), displays backend-calculated subtotal, volume tier discount, `BULK10`/`BULK500` coupon discount, 5% GST, shipping (`₹150` under `₹2,000`, free at `₹2,000+`), and places orders via `POST /api/orders`.
- **`login.html`:** Authenticates via `POST /api/auth/login`, stores JWT (`bb_token`) and user (`bb_user`), redirects admins to `admin.html` and buyers to `products.html` (or return URL).
- **`register.html`:** Validates name, email, 10-digit phone, password (`>= 6` chars), and confirm password; submits to `POST /api/auth/register` and redirects to `login.html`.
- **`orders.html`:** Fetches `GET /api/orders`, displays order history, 3-step logistics tracker, GST invoice modal (`GET /api/orders/:orderId`), reorder button, and `Cancel` button (only for `Pending` orders) calling `PATCH /api/orders/:orderId/cancel`.
- **`admin.html`:** Blocks non-admins (`isAdmin()`), loads `GET /api/admin/stats`, `orders`, `products`, `customers`, and `inquiries`; enforces valid-only next order status options (`PATCH /api/admin/orders/:orderId/status`), product CRUD (`POST/PUT/DELETE /api/products`), and inquiry status updates (`New` / `Responded` / `Closed`).
- **`contact.html`:** Validates and submits inquiries to `POST /api/inquiries`, shows confirmation toast, and resets the form.
- **`about.html`:** Includes `js/api.js` for consistent navbar auth state and live cart badge.

---

## 4. Actual Test Results

**Command executed:**
```powershell
node test/testOrders.mjs; node test/testAdminInquiries.mjs; node test/testIntegration.mjs
```

| Suite / Test Case | Real Output | Status |
|---|---|---|
| `test/testOrders.mjs` (13 checks) | `COUNTS_BEFORE` = `COUNTS_AFTER` (`17` products, `4` orders, `11` items, `2` users, `0` cart_items); `401` unauth, `400` empty cart/bad coupon, `201` order (`total=6325`), `400` duplicate order, `200` cancel + stock restored `115->120` | PASS |
| `test/testAdminInquiries.mjs` (8 checks) | `401`/`403` admin security, `GET /api/admin/stats` (`totalRevenue=87893`), `GET /api/admin/orders`, `PATCH` status + stock restore, `GET /api/admin/customers`, `GET /api/admin/products`, `POST/GET/PATCH` inquiries | PASS |
| `test/testIntegration.mjs` (11 checks) | All 9 HTML pages + `api.js`/`script.js`/`style.css` (`200`), registration (`201`), buyer & admin login (`200`), `401`/`403` guards, product search (`200`), cart add/update/remove (`total=7028`), checkout (`201`, `total=6325`), `Pending->Dispatched->Delivered` (`200`), `Delivered->Cancelled` (`400`), order cancel + stock restore (`200`), inquiry `New->Responded` (`201->200`) | PASS |

---

## 5. Remaining Bugs / Limitations
- **Live Chrome DevTools browser run:** Automated Chrome DevTools connection failed with `ENOENT` (`DevToolsActivePort` not found because Chrome remote debugging was not active). All 9 HTML pages, CSS, and JS files were verified via HTTP `200` and all backend/integration flows passed via `test/testIntegration.mjs`.
- **Forgot Password modal on `login.html`:** Still uses the prototype helper (`openResetPasswordModal`) because no `/api/auth/reset-password` endpoint was part of the API specification.

---

## 6. Exact Commands to Start the Application
```powershell
npm install
npm start
```

## 7. Exact URL to Open
`http://localhost:3000`

## 8. Default Demo Login Credentials
- **Customer (Wholesale Buyer):** `mess@apexhostel.com` / `buyer123`
- **Admin:** `admin@bulkbasket.com` / `admin123`

---

## 9. Faculty Demo Script (5–7 Minutes) & Viva Q&A

### Demo Script
1. **Home & Catalog (1 min):** Open `http://localhost:3000`, show dynamic products loaded from SQLite, search `"basmati"` on `products.html`, and filter by category (`Rice`).
2. **Customer Registration & Login (1 min):** Register a new buyer on `register.html` (or sign in as `mess@apexhostel.com` / `buyer123` on `login.html`). Show navbar updating with the user's name and live cart badge.
3. **Cart & Pricing Engine (1.5 min):** Add 5 packs of *Classic Sona Masoori Rice* (`₹1,380` each) on `products.html`, open `cart.html`, and point out automatic **3% volume discount**, **5% GST**, and **FREE shipping** above `₹2,000`. Apply `BULK10` for an extra 10% off.
4. **Checkout & Order Tracking (1.5 min):** Enter a delivery address and place the order (`POST /api/orders`). Open `orders.html`, view the **GST Invoice**, and cancel the `Pending` order to show warehouse stock is restored.
5. **Contact & Admin Portal (1.5 min):** Submit an inquiry on `contact.html`, then log in as Admin (`admin@bulkbasket.com` / `admin123`) on `admin.html` to show live KPIs, order status transitions, low-stock highlights, customer spend, and inquiry status updates (`New` → `Responded`).

### Likely Viva Questions & Short Answers
- **Why JWT?** Stateless authentication: the server signs a token with `JWT_SECRET` (stored in `.env`) and verifies it on protected routes (`requireAuth`) without storing sessions in memory.
- **Why `bcryptjs`?** Passwords are never stored in plain text; `bcryptjs` hashes passwords with a salt (12 rounds) so even if the database is leaked, original passwords cannot be read.
- **Why Zod?** Zod validates and sanitizes request bodies at the API boundary, returning clear `400` errors before any SQL query runs.
- **Why SQLite transactions?** Checkout (`POST /api/orders`) and cancellation (`PATCH /api/orders/:orderId/cancel`) use `db.transaction(...)` so stock deduction/restoration, order insertion, and cart clearing succeed or fail atomically.
- **How is GST & discount calculated?** Volume discounts (`5–9` = 3%, `10+` = 7%) and coupon discounts (`BULK10`, `BULK500`) are subtracted first; 5% GST is applied to the discounted taxable amount, and shipping is `₹150` below `₹2,000` subtotal or free at `₹2,000+`.
- **How are Admin routes protected?** `requireAuth` verifies the JWT, and `requireAdmin` checks `req.user.role === 'Admin'`, returning `403 Forbidden` for regular buyers.
