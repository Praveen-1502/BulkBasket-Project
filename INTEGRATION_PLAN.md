# BulkBasket Frontend–Backend Integration Plan

## 1. Current State Summary

### Backend (Already Built)
- **Server:** `server.js` (Express, Helmet CSP, CORS, cookie-parser, static serving from project root on `http://localhost:3000`).
- **Database:** `server/db.js` (`better-sqlite3` with WAL mode and `foreign_keys = ON`) + `bulkbasket.db` (7 tables: `users`, `products`, `orders`, `order_items`, `inquiries`, `password_resets`, `cart_items`).
- **Seed Data:** `server/seed.js` (17 products, 4 demo orders, 2 demo users: `mess@apexhostel.com` / `buyer123` and `admin@bulkbasket.com` / `admin123`).
- **Existing API Routes:**
  - `GET /api/health`
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
  - `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:productId`, `DELETE /api/cart/:productId`, `DELETE /api/cart`
  - `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:orderId`, `PATCH /api/orders/:orderId/cancel`
  - `GET /api/admin/stats`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:orderId/status`, `GET /api/admin/customers`, `GET /api/admin/products`, `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/:id`
  - `POST /api/inquiries`

### Backend Fixes Needed (Step 2)
1. **`PATCH /api/admin/orders/:orderId/status`:** Enforce strict state machine (`Pending -> Dispatched | Cancelled`, `Dispatched -> Delivered | Cancelled`, `Delivered` and `Cancelled` terminal -> `400`), remove uncancel/re-deduct logic, and ensure cancellation restores stock once inside a transaction.
2. **Inquiry statuses:** Standardize on `New -> Responded -> Closed` (default `'New'`), removing `'Open'`, and update `server/routes/inquiries.js`, `server/routes/admin.js`, `server/db.js` default, and any existing rows safely.
3. **Test cleanup:** Ensure `test/testOrders.mjs` and `test/testAdminInquiries.mjs` clean up any created records and can be re-run cleanly.
4. **Static serving & relative URLs:** Confirm Express serves all 9 pages at `http://localhost:3000` and all frontend API calls use relative `/api/...` paths.

---

## 2. Page-by-Page Frontend Integration Plan

### Shared Helper: `js/api.js` (New)
- Included on all 9 HTML pages before `js/script.js`.
- Wraps `fetch` with `Content-Type: application/json` and `Authorization: Bearer <token>`.
- Stores `bb_token` and `bb_user` (`id`, `name`, `email`, `phone`, `businessName`, `category`, `gstin`, `role`) in `localStorage`.
- Handles `401` (clears session, redirects to `login.html?redirect=...`) and `403` (shows `"Access denied"` toast, redirects).
- Exposes `apiRequest()`, `isLoggedIn()`, `isAdmin()`, `getCurrentUser()`, `setAuthSession()`, `clearAuthSession()`, `logout()`, `showToast()`, `showLoader()`, `escapeHTML()`, and `updateNavbar()`.
- Updates navbar on every page: Login/Register when logged out; Orders/Cart/Logout when customer; Admin/Logout when admin; plus live cart count badge from `GET /api/cart` when logged in.

### Page Changes
1. **`index.html`:** Load featured products dynamically from `GET /api/products`, derive category counts/links, keep search navigation to `products.html?search=...`, and wire Add to Cart to `POST /api/cart` (redirecting to `login.html?redirect=index.html` if logged out).
2. **`products.html`:** Fetch products from `GET /api/products` (with `?category=`, `?search=`, `?sort=`), show loading spinner, empty state, out-of-stock state, and wire Add to Cart to `POST /api/cart` (redirecting to `login.html` if logged out).
3. **`cart.html`:** Fetch cart from `GET /api/cart` (redirect to `login.html?redirect=cart.html` if logged out); update quantity (`PUT /api/cart/:productId`), remove item (`DELETE /api/cart/:productId`), clear cart (`DELETE /api/cart`); display backend-calculated subtotal, tier discount, GST, shipping, and grand total; support `BULK10` / `BULK500` coupon preview + delivery address checkout via `POST /api/orders`, then show order ID and redirect to `orders.html`.
4. **`login.html`:** Connect `handleLoginSubmit` to `POST /api/auth/login`, store JWT + user via `setAuthSession()`, redirect admins to `admin.html` and customers to `redirect` param or `products.html`.
5. **`register.html`:** Match client-side validation to backend Zod rules (name, email, 10-digit phone, password min 6, confirm password), call `POST /api/auth/register`, show toast, and redirect to `login.html`.
6. **`orders.html`:** Require login (`login.html?redirect=orders.html`), fetch `GET /api/orders`, render order cards + GST invoice modal (`GET /api/orders/:orderId`), and wire Cancel button (only for `Pending` orders) to `PATCH /api/orders/:orderId/cancel` with confirmation and list refresh.
7. **`admin.html`:** Guard with `isAdmin()` (redirect non-admins with `"Access denied"`), fetch `GET /api/admin/stats`, `GET /api/admin/orders`, `GET /api/admin/customers`, `GET /api/admin/products`, `GET /api/admin/inquiries`, wire status dropdowns to `PATCH /api/admin/orders/:orderId/status` (showing ONLY valid next statuses), product add/edit/delete to `POST/PUT/DELETE /api/products`, and inquiry status updates (`New` / `Responded` / `Closed`) to `PATCH /api/admin/inquiries/:id`.
8. **`contact.html`:** Connect form submission to `POST /api/inquiries` with client-side validation, success toast, and form reset.
9. **`about.html`:** Keep UI intact; include `js/api.js` before `js/script.js` so navbar auth state and cart badge work consistently.
