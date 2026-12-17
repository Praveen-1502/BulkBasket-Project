# BulkBasket - Bulk Grocery Delivery System

**Domain:** Full Stack Web Development  
**Academic Level:** 5th Semester Computer Science & Engineering Mini Project  
**Examination Phase:** Phase 1 - Frontend Prototype & UI/UX Architecture  

---

## 📌 Project Overview
**BulkBasket** is a modern, responsive, and premium web application designed to solve the procurement and supply-chain challenges of commercial kitchens, hostel messes, canteens, catering services, kirana retailers, and large households. 

Unlike conventional grocery platforms tailored for 500g retail consumer packs, BulkBasket facilitates bulk wholesale purchasing (25kg–50kg grain sacks, 15L commercial edible oil tins, and bulk dry fruit cartons) at direct-from-mill prices with integrated tiered logistics.

---

## 🎨 Design System & Theme
- **Primary Brand Color:** Dark Green (`#14532d` / `#0f3d21`)
- **Secondary Accent:** Fresh Green (`#22c55e` / `#dcfce7`)
- **Wholesale Highlights:** Warm Gold (`#f59e0b`) & Amber Orange (`#ea580c`)
- **Backgrounds:** Clean White (`#ffffff`) and Off-White / Soft Slate (`#f8fafc`)
- **Typography:** `Plus Jakarta Sans` via Google Fonts
- **Icons:** Bootstrap Icons 1.11.3
- **Grid & Framework:** Bootstrap 5.3 + Custom CSS3 animations

---

## 📂 Project Structure
```text
BulkBasket/
│
├── index.html          # Professional Landing Page (Hero, Stats, Categories, Popular Deals, Testimonials)
├── products.html       # Full Wholesale Catalog with Live Search, Category Filters, Sort, and Product Details Modal
├── cart.html           # Interactive Shopping Cart with Volume Tier Discounts, Promo Codes, Stock Deduction & Checkout
├── orders.html         # Customer Order History, 3-Step Logistics Tracking, Reorder, Cancel & GST Invoice View
├── login.html          # Authentication Login with Credential Verification, Demo Chips & Password Reset Modal
├── register.html       # Multi-field Wholesale Registration with Role, GSTIN & Account Persistence
├── about.html          # Project Vision, Academic Objectives, Supply Chain Benefits, Tech Stack
├── contact.html        # Inquiry Submission Form (Synced to Admin Portal), Warehouse Map, and FAQs
├── admin.html          # Role-Guarded Admin Portal (KPIs, Orders, Product Edit/Restock, Customers & Inquiries)
│
├── css/
│   └── style.css       # Unified Professional CSS Stylesheet
│
├── js/
│   └── script.js       # Centralized Data Store, Cart Engine, LocalStorage Sync & Toast Controller
│
└── images/             # Static Assets & Icons
```

---

## 🚀 Key Functional Features Implemented

### 1. Home Page (`index.html`)
- Fixed navigation with active page indicators and live cart item counter badge.
- High-impact Hero Section with wholesale headline: *"Your One-Stop Destination for Bulk Grocery Shopping"*.
- Quick search bar in the hero that immediately navigates to products with search filters pre-applied.
- Key Metrics counter bar (500+ Items, 10,000+ Orders, 35% Savings, 24/7 Logistics).
- 7 core grocery category cards with direct link filters.
- Dynamic popular products grid featuring instant quantity controls and toast feedback.
- "Why Choose Us", "Who We Serve", and Client Testimonials sections.

### 2. Products Catalog (`products.html`)
- 17 realistic sample bulk grocery products across all mandatory categories:
  - **Rice:** Royal Heritage Basmati (25kg), Classic Sona Masoori (25kg), Kolam Raw Rice (50kg)
  - **Wheat:** Sharbati Atta (50kg), Commercial Bakery Maida (25kg)
  - **Pulses:** Desi Toor Dal (25kg), Moong Dal (10kg), Kabuli Chana (25kg)
  - **Oils:** Sunflower Cooking Oil (15L Tin), Pure Mustard Oil (15L Tin)
  - **Spices:** Salem Turmeric (10kg), Kashmiri Chilli (5kg), Cumin Seeds / Jeera (5kg)
  - **Sugar:** Sulphur-Free Cane Sugar (50kg), Organic Jaggery Blocks (20kg)
  - **Dry Fruits:** California Almonds (10kg), Cashew Nuts W320 (10kg)
- Live interactive search bar (filters by name, description, pack size).
- Zero-reload category sidebar buttons with category item counters.
- Multi-option sorting (Price: Low to High, Price: High to Low, Name: A-Z, Rating).
- Quantity stepper controls (`+` / `-`) for each item.

### 3. Wholesale Cart & Checkout (`cart.html`)
- Full itemized table with image, packaging size, unit wholesale price, and quantity adjustments.
- Real-time client-side calculation:
  - **Items Gross Total**
  - **Wholesale Coupon Code Discount:** Try `BULK10` for 10% off or `BULK500` for ₹500 off.
  - **GST Calculation (5%)**
  - **Heavy Logistics Delivery:** Automatic **FREE Delivery** on orders ₹2,000 and above (₹150 below ₹2,000).
- Interactive Checkout Modal:
  - Delivery address, mobile number, organization name, and optional GSTIN.
  - Delivery date picker and preferred kitchen slot (Morning 6-10 AM, Standard, Evening).
  - Payment modes: UPI/QR, Cash on Delivery (COD), Net Banking / Commercial Credit.
  - Simulated Order Confirmation with auto-generated Order ID (e.g. `BB-2026-XXXX`).
  - Saved automatically to `localStorage` for live viewing in the Admin Portal!

### 4. Admin Management Dashboard (`admin.html`)
- **Executive KPIs:** Live Total Revenue (₹), Total Consignments, Catalog Items, and Wholesale Buyers.
- **Product Management:**
  - View all live catalog items with stock status.
  - **"Add New Wholesale Product"** modal to inject new products straight into state.
  - Delete product action with immediate UI update.
- **Order Management:**
  - View all customer orders (including new checkouts placed during live demo).
  - Update milestone status via dropdown: `Pending` ➔ `Dispatched` ➔ `Delivered` ➔ `Cancelled`.
  - Filter orders by status.
- **Wholesale Customer Directory:** Registered educational messes, cloud kitchens, and retailers.

### 5. Authentication & Forms (`login.html`, `register.html`, `contact.html`)
- Frontend validation using regular expressions (email pattern, 10-digit mobile number, minimum password lengths, password match verification).
- **Fast 1-Click Demo Login Chips** on `login.html`:
  - **Demo Wholesaler:** `mess@apexhostel.com` / `buyer123`
  - **Demo Admin:** `admin@bulkbasket.com` / `admin123`
- Session persistence in `localStorage.bulk_user` dynamically updates the global navigation bar with user profile dropdown.

---

## 💻 How to Run & Test
1. Simply double-click `index.html` or open any `.html` file in any modern web browser (Google Chrome, Microsoft Edge, Mozilla Firefox, Safari).
2. Alternatively, if using VS Code, right-click `index.html` and click **"Open with Live Server"**.
3. No Node.js server, Python backend, or database setup is required for Phase 1 prototype demonstration.

---

## 🎯 Viva / Examination Highlights
When presenting to the examiner:
1. **Explain the Domain Problem:** Highlight that existing apps (Blinkit, Zepto, BigBasket) cater to small retail packs, whereas college messes, restaurants, and caterers require bulk sacks (25kg–50kg) and 15L tins.
2. **Demonstrate Cart Persistence:** Add 2 items from `products.html`, refresh the page or navigate to `cart.html`, and show that quantities persist via `localStorage`.
3. **Demonstrate Checkout ➔ Admin Sync:** Complete checkout on `cart.html`, note down the generated Order ID, then open `admin.html` to show the new order appearing in the Recent Orders table!
4. **Demonstrate Dynamic Discounts:** Enter voucher `BULK10` in the cart to showcase instant 10% wholesale calculation.
