/* ==========================================================================
   BulkBasket - Bulk Grocery Delivery System
   Unified JavaScript Engine (Data Store, Cart, Filtering, Admin & Auth)
   ========================================================================== */

// 1. Initial Master Grocery Product Data (Wholesale Packs)
const DEFAULT_PRODUCTS = [
  // --- Rice ---
  {
    id: 1,
    name: "Royal Heritage Basmati Rice",
    category: "Rice",
    packSize: "25 kg Sack",
    price: 2450,
    mrp: 2950,
    rating: 4.8,
    reviews: 142,
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 85,
    description: "Long-grain aged aromatic Basmati rice, perfect for biryanis, restaurants, and catering services."
  },
  {
    id: 2,
    name: "Classic Sona Masoori Rice",
    category: "Rice",
    packSize: "25 kg Sack",
    price: 1380,
    mrp: 1650,
    rating: 4.6,
    reviews: 98,
    image: "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 120,
    description: "Lightweight and aromatic medium-grain rice, ideal for daily cafeteria, hostel, and household consumption."
  },
  {
    id: 3,
    name: "Wada Kolam Raw Rice",
    category: "Rice",
    packSize: "50 kg Sack",
    price: 2400,
    mrp: 2900,
    rating: 4.7,
    reviews: 64,
    image: "https://images.unsplash.com/photo-1568644396922-5c3bfae12521?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 40,
    description: "Bulk commercial grade Kolam rice with superior cooking expansion and natural fluffiness."
  },

  // --- Wheat ---
  {
    id: 4,
    name: "Sharbati Whole Wheat Atta",
    category: "Wheat",
    packSize: "50 kg Sack",
    price: 1850,
    mrp: 2200,
    rating: 4.9,
    reviews: 210,
    image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 65,
    description: "100% pure MP Sharbati golden grains, stone-ground chakki fresh flour for soft rotis."
  },
  {
    id: 5,
    name: "Commercial Bakery Maida",
    category: "Wheat",
    packSize: "25 kg Sack",
    price: 890,
    mrp: 1050,
    rating: 4.5,
    reviews: 45,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 55,
    description: "Super fine refined wheat flour formulated for bakeries, pizzerias, and fast food kitchens."
  },

  // --- Pulses ---
  {
    id: 6,
    name: "Desi Toor Dal (Unpolished)",
    category: "Pulses",
    packSize: "25 kg Sack",
    price: 3600,
    mrp: 4200,
    rating: 4.8,
    reviews: 178,
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 48,
    description: "Unpolished organic yellow pigeon peas loaded with natural protein without artificial coloring."
  },
  {
    id: 7,
    name: "Organic Moong Dal Yellow",
    category: "Pulses",
    packSize: "10 kg Pack",
    price: 1350,
    mrp: 1600,
    rating: 4.7,
    reviews: 82,
    image: "https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 90,
    description: "Split yellow moong dal, easy to digest and perfect for large scale meal preparations."
  },
  {
    id: 8,
    name: "Premium Kabuli Chana (Chickpeas)",
    category: "Pulses",
    packSize: "25 kg Sack",
    price: 2950,
    mrp: 3450,
    rating: 4.6,
    reviews: 112,
    image: "https://images.unsplash.com/photo-1585994192701-f1a505c817ea?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 38,
    description: "Grade-A bold white chickpeas, uniform size, excellent for catering chole dishes."
  },

  // --- Oils ---
  {
    id: 9,
    name: "Refined Sunflower Cooking Oil",
    category: "Oils",
    packSize: "15 Litre Commercial Tin",
    price: 1890,
    mrp: 2250,
    rating: 4.8,
    reviews: 310,
    image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 110,
    description: "High smoke-point triple refined sunflower oil enriched with Vitamins A & D."
  },
  {
    id: 10,
    name: "Pure Kachi Ghani Mustard Oil",
    category: "Oils",
    packSize: "15 Litre Commercial Tin",
    price: 2150,
    mrp: 2550,
    rating: 4.7,
    reviews: 165,
    image: "https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 75,
    description: "Cold-pressed traditional pungent mustard oil, ideal for North & East Indian commercial curries."
  },

  // --- Spices ---
  {
    id: 11,
    name: "Salem Bold Turmeric Powder",
    category: "Spices",
    packSize: "10 kg Pack",
    price: 1650,
    mrp: 2000,
    rating: 4.9,
    reviews: 95,
    image: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 60,
    description: "High curcumin Salem turmeric ground with zero chemicals, deep natural golden hue."
  },
  {
    id: 12,
    name: "Whole Kashmiri Red Chilli",
    category: "Spices",
    packSize: "5 kg Bulk Carton",
    price: 1950,
    mrp: 2350,
    rating: 4.8,
    reviews: 130,
    image: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 45,
    description: "Mild heat with vibrant natural crimson red color, essential for restaurant gravies."
  },
  {
    id: 13,
    name: "Whole Cumin Seeds (Jeera)",
    category: "Spices",
    packSize: "5 kg Pack",
    price: 2800,
    mrp: 3200,
    rating: 4.9,
    reviews: 88,
    image: "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 50,
    description: "Clean machine-sorted aromatic cumin seeds, high essential oil retention."
  },

  // --- Sugar ---
  {
    id: 14,
    name: "Sulphur-Free M-30 Refined Sugar",
    category: "Sugar",
    packSize: "50 kg Sack",
    price: 2150,
    mrp: 2450,
    rating: 4.7,
    reviews: 240,
    image: "https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 150,
    description: "Pure sparkling white cane sugar, 100% sulphur-free, food-grade for sweet marts and cafeterias."
  },
  {
    id: 15,
    name: "Kolhapur Organic Jaggery Blocks",
    category: "Sugar",
    packSize: "20 kg Box",
    price: 1250,
    mrp: 1500,
    rating: 4.8,
    reviews: 73,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 42,
    description: "Chemical-free traditional solid jaggery blocks, rich in natural iron and minerals."
  },

  // --- Dry Fruits ---
  {
    id: 16,
    name: "California Whole Almonds (Badam)",
    category: "Dry Fruits",
    packSize: "10 kg Bulk Box",
    price: 7200,
    mrp: 8500,
    rating: 4.9,
    reviews: 164,
    image: "https://images.unsplash.com/photo-1508746829417-e6f548d8d6ed?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 30,
    description: "Premium Nonpareil California almonds, crunchy, nutrient-dense wholesale pack."
  },
  {
    id: 17,
    name: "Premium Cashew Nuts (W320 Grade)",
    category: "Dry Fruits",
    packSize: "10 kg Bulk Tin",
    price: 7900,
    mrp: 9200,
    rating: 4.9,
    reviews: 148,
    image: "https://images.unsplash.com/photo-1536591375315-1988d689b147?auto=format&fit=crop&w=600&q=80",
    inStock: true,
    stockCount: 25,
    description: "Even-sized whole white cashews (W320), vacuum packed for sweet makers and hotels."
  }
];

// Initial Demo Orders (For Admin Dashboard & Buyer Tracking)
const DEFAULT_ORDERS = [
  {
    orderId: "BB-2026-9041",
    customer: "Green Valley Hostel Mess",
    email: "mess@greenvalley.edu",
    phone: "+91 98451 22345",
    gstin: "29AABCG1234K1Z5",
    address: "Block C Mess Kitchen, Green Valley Campus, Bengaluru - 560064",
    slot: "05 Nov 2026 (Morning)",
    date: "04 Nov 2026",
    itemsCount: 6,
    items: [
      { id: 1, name: "Royal Heritage Basmati Rice", packSize: "25 kg Sack", price: 2450, quantity: 3 },
      { id: 6, name: "Desi Toor Dal (Unpolished)", packSize: "25 kg Sack", price: 3600, quantity: 2 },
      { id: 9, name: "Refined Sunflower Cooking Oil", packSize: "15 Litre Commercial Tin", price: 1890, quantity: 1 }
    ],
    subtotal: 16440,
    tierDiscount: 0,
    couponDiscount: 0,
    gstAmount: 822,
    shippingFee: 0,
    total: 17262,
    status: "Delivered",
    payment: "UPI / Business"
  },
  {
    orderId: "BB-2026-9042",
    customer: "Annapurna Grand Restaurant",
    email: "purchase@annapurnagrand.com",
    phone: "+91 98223 88910",
    gstin: "29AADCA5678M1Z2",
    address: "42 Residency Road, Central Commercial Kitchen, Bengaluru - 560025",
    slot: "05 Nov 2026 (Morning)",
    date: "04 Nov 2026",
    itemsCount: 14,
    items: [
      { id: 1, name: "Royal Heritage Basmati Rice", packSize: "25 kg Sack", price: 2450, quantity: 6 },
      { id: 4, name: "Sharbati Whole Wheat Atta", packSize: "50 kg Sack", price: 1850, quantity: 5 },
      { id: 9, name: "Refined Sunflower Cooking Oil", packSize: "15 Litre Commercial Tin", price: 1890, quantity: 3 }
    ],
    subtotal: 29620,
    tierDiscount: 718,
    couponDiscount: 0,
    gstAmount: 1445,
    shippingFee: 0,
    total: 30347,
    status: "Dispatched",
    payment: "Net Banking"
  },
  {
    orderId: "BB-2026-9043",
    customer: "Rajesh Kirana & General Store",
    email: "rajeshkirana@gmail.com",
    phone: "+91 96112 33445",
    gstin: "",
    address: "Shop 12, Market Main Road, Jayanagar, Bengaluru - 560011",
    slot: "04 Nov 2026 (Afternoon)",
    date: "03 Nov 2026",
    itemsCount: 9,
    items: [
      { id: 2, name: "Classic Sona Masoori Rice", packSize: "25 kg Sack", price: 1380, quantity: 5 },
      { id: 14, name: "Sulphur-Free M-30 Refined Sugar", packSize: "50 kg Sack", price: 2150, quantity: 4 }
    ],
    subtotal: 15500,
    tierDiscount: 207,
    couponDiscount: 0,
    gstAmount: 765,
    shippingFee: 0,
    total: 16058,
    status: "Delivered",
    payment: "Cash on Delivery"
  },
  {
    orderId: "BB-2026-9044",
    customer: "Apex Educational Trust Mess (Ramesh Murthy)",
    email: "mess@apexhostel.com",
    phone: "9845122345",
    gstin: "29AABCA9012P1Z8",
    address: "Apex Hostel Block A, Bannerghatta Road, Bengaluru - 560076",
    slot: "06 Nov 2026 (Morning)",
    date: "03 Nov 2026",
    itemsCount: 10,
    items: [
      { id: 4, name: "Sharbati Whole Wheat Atta", packSize: "50 kg Sack", price: 1850, quantity: 5 },
      { id: 6, name: "Desi Toor Dal (Unpolished)", packSize: "25 kg Sack", price: 3600, quantity: 3 },
      { id: 11, name: "Salem Bold Turmeric Powder", packSize: "10 kg Pack", price: 1650, quantity: 2 }
    ],
    subtotal: 23350,
    tierDiscount: 278,
    couponDiscount: 0,
    gstAmount: 1154,
    shippingFee: 0,
    total: 24226,
    status: "Pending",
    payment: "Net Banking / Credit"
  }
];

// Initial Demo Accounts
const DEFAULT_USERS = [
  {
    name: "Ramesh Murthy",
    email: "mess@apexhostel.com",
    password: "buyer123",
    phone: "9845122345",
    businessName: "Apex Educational Trust Mess",
    category: "Hostel / College Mess",
    gstin: "29AABCA9012P1Z8",
    role: "Wholesale Buyer",
    registeredAt: "2026-10-10T09:00:00.000Z"
  },
  {
    name: "BulkBasket Admin",
    email: "admin@bulkbasket.com",
    password: "admin123",
    phone: "9876543210",
    businessName: "BulkBasket Central Operations",
    category: "Operations Admin",
    gstin: "29AAACB4321D1Z1",
    role: "Admin",
    registeredAt: "2026-10-01T08:00:00.000Z"
  }
];

// 2. Storage Helpers
function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getProducts() {
  const stored = localStorage.getItem("bulk_products");
  if (!stored) {
    localStorage.setItem("bulk_products", JSON.stringify(DEFAULT_PRODUCTS));
    return DEFAULT_PRODUCTS.map(p => ({ ...p }));
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return DEFAULT_PRODUCTS.map(p => ({ ...p }));
  }
}

function saveProducts(products) {
  localStorage.setItem("bulk_products", JSON.stringify(products));
}

function getCart() {
  const stored = localStorage.getItem("bulk_cart");
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem("bulk_cart", JSON.stringify(cart));
  updateCartBadges();
}

function getOrders() {
  const stored = localStorage.getItem("bulk_orders");
  if (!stored) {
    localStorage.setItem("bulk_orders", JSON.stringify(DEFAULT_ORDERS));
    return DEFAULT_ORDERS.map(o => ({ ...o }));
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return DEFAULT_ORDERS.map(o => ({ ...o }));
  }
}

function saveOrders(orders) {
  localStorage.setItem("bulk_orders", JSON.stringify(orders));
}

function getUsers() {
  const stored = localStorage.getItem("bulk_users");
  if (!stored) {
    localStorage.setItem("bulk_users", JSON.stringify(DEFAULT_USERS));
    return DEFAULT_USERS.map(u => ({ ...u }));
  }
  try {
    return JSON.parse(stored);
  } catch (e) {
    return DEFAULT_USERS.map(u => ({ ...u }));
  }
}

function saveUsers(users) {
  localStorage.setItem("bulk_users", JSON.stringify(users));
}

function getInquiries() {
  const stored = localStorage.getItem("bulk_inquiries");
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch (e) {
    return [];
  }
}

function saveInquiries(inquiries) {
  localStorage.setItem("bulk_inquiries", JSON.stringify(inquiries));
}

function getUser() {
  const stored = localStorage.getItem("bulk_user");
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch (e) {
    return null;
  }
}

// Wholesale Volume Tier Discount Helper
function getTierDiscountPercent(quantity) {
  const q = parseInt(quantity) || 0;
  if (q >= 10) return 7;
  if (q >= 5) return 3;
  return 0;
}

// 3. Cart Operations (Backend API-backed)
async function addToCart(productId, quantity = 1) {
  if (!isLoggedIn()) {
    showToast('Sign In Required', 'Please log in to add items to your wholesale cart.', 'info');
    const currentPage = window.location.pathname.split('/').pop() || 'products.html';
    setTimeout(() => {
      window.location.href = `login.html?redirect=${encodeURIComponent(currentPage)}`;
    }, 600);
    return false;
  }

  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  try {
    const data = await apiRequest('/api/cart', {
      method: 'POST',
      body: { productId: Number(productId), quantity: qty },
    });

    const totalUnits = data?.summary?.totalUnits ?? 0;
    document.querySelectorAll('.cart-count-badge').forEach((b) => {
      b.textContent = String(totalUnits);
    });

    showToast('Added to Cart!', data.message || 'Item added to your wholesale cart.', 'success');
    return true;
  } catch (err) {
    showToast('Could Not Add Item', err.message || 'Failed to add item to cart.', 'danger');
    return false;
  }
}

function updateCartQty(productId, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === Number(productId));
  if (!item) return;

  const nextQty = item.quantity + delta;
  if (nextQty <= 0) {
    removeFromCart(productId);
    return;
  }

  const products = getProducts();
  const product = products.find(p => p.id === Number(productId));
  const available = product && typeof product.stockCount === "number" ? product.stockCount : 999;

  if (delta > 0 && nextQty > available) {
    showToast("Max Stock Reached", `Only ${available} packs available in warehouse.`, "info");
    return;
  }

  item.quantity = nextQty;
  saveCart(cart);
  if (typeof renderCartPage === "function") {
    renderCartPage();
  }
}

function setCartQtyDirect(productId, newQty) {
  const val = parseInt(newQty);
  if (isNaN(val) || val <= 0) {
    removeFromCart(productId);
    return;
  }
  const products = getProducts();
  const product = products.find(p => p.id === Number(productId));
  const available = product && typeof product.stockCount === "number" ? product.stockCount : 999;

  const cappedVal = Math.min(val, available);
  if (val > available) {
    showToast("Adjusted to Available Stock", `Only ${available} packs available for ${product ? product.name : 'this item'}.`, "info");
  }

  const cart = getCart();
  const item = cart.find(i => i.id === Number(productId));
  if (item) {
    item.quantity = cappedVal;
    saveCart(cart);
    if (typeof renderCartPage === "function") {
      renderCartPage();
    }
  }
}

function removeFromCart(productId) {
  let cart = getCart();
  const item = cart.find(i => i.id === Number(productId));
  cart = cart.filter(i => i.id !== Number(productId));
  saveCart(cart);
  if (item) {
    showToast("Item Removed", `${item.name} was removed from your cart.`, "info");
  }
  if (typeof renderCartPage === "function") {
    renderCartPage();
  }
}

function clearCart() {
  saveCart([]);
  if (typeof renderCartPage === "function") {
    renderCartPage();
  }
  showToast("Cart Cleared", "All items have been removed from your wholesale cart.", "info");
}

// 4. Update Navigation Badge
function updateCartBadges() {
  const cart = getCart();
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const badges = document.querySelectorAll(".cart-count-badge");
  badges.forEach(badge => {
    badge.textContent = totalCount;
  });
}

// 5. Toast Notifications
function showToast(title, message, type = "success") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `custom-toast border-${type}`;

  const iconClass = type === "success" 
    ? "bi-check-circle-fill text-success" 
    : type === "info" 
    ? "bi-info-circle-fill text-primary" 
    : "bi-exclamation-triangle-fill text-danger";

  toast.innerHTML = `
    <i class="bi ${iconClass} fs-4"></i>
    <div class="flex-grow-1">
      <strong class="d-block text-dark">${title}</strong>
      <small class="text-muted">${message}</small>
    </div>
    <button type="button" class="btn-close ms-2" onclick="this.parentElement.remove()"></button>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.4s ease";
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// 6. Format Currency
function formatCurrency(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

// 7. Render Product Card Component (Reusable)
function createProductCardHTML(product) {
  const discountPercent = Math.round(((product.mrp - product.price) / product.mrp) * 100);
  const packSize = product.pack_size || product.packSize || '';
  const stockCount = typeof product.stock_count === 'number'
    ? product.stock_count
    : (typeof product.stockCount === 'number' ? product.stockCount : (product.in_stock || product.inStock ? 50 : 0));
  const isOut = product.in_stock === 0 || product.inStock === false || stockCount <= 0;
  const isLow = !isOut && stockCount <= 15;

  const stockBadge = isOut
    ? `<span class="product-badge-stock bg-danger text-white">Out of Stock</span>`
    : isLow
    ? `<span class="product-badge-stock bg-warning text-dark">Low Stock: ${stockCount} left</span>`
    : `<span class="product-badge-stock bg-dark bg-opacity-75 text-white">${stockCount} Packs Ready</span>`;

  return `
    <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
      <div class="product-card ${isOut ? 'out-of-stock' : ''}">
        <div class="product-image-container product-card-clickable" onclick="openProductDetailModal(${product.id})">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" class="product-image" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'">
          <span class="product-badge-discount">SAVE ${discountPercent}%</span>
          <span class="product-badge-category">${escapeHTML(product.category)}</span>
          ${stockBadge}
        </div>
        <div class="product-card-body">
          <div class="product-rating d-flex justify-content-between align-items-center">
            <span>
              <i class="bi bi-star-fill"></i>
              <span class="fw-bold">${product.rating}</span>
              <span>(${product.reviews} reviews)</span>
            </span>
            <button type="button" class="btn btn-link btn-sm p-0 text-success text-decoration-none fw-semibold" onclick="openProductDetailModal(${product.id})">
              Details & Tiers
            </button>
          </div>
          <h3 class="product-title product-card-clickable" title="${escapeHTML(product.name)}" onclick="openProductDetailModal(${product.id})">${escapeHTML(product.name)}</h3>
          <div class="product-pack-size d-flex flex-wrap gap-1 align-items-center">
            <span class="badge-bulk"><i class="bi bi-box-seam me-1"></i>${escapeHTML(packSize)}</span>
            <span class="badge bg-warning-subtle text-dark border border-warning-subtle" style="font-size: 0.7rem;">5+ extra 3% off</span>
          </div>
          <p class="text-muted small mb-3 text-truncate" title="${escapeHTML(product.description)}">${escapeHTML(product.description)}</p>
          
          <div class="product-pricing">
            <span class="product-price-current">${formatCurrency(product.price)}</span>
            <span class="product-price-original">${formatCurrency(product.mrp)}</span>
            <span class="product-savings">Wholesale Rate (Excl. 5% GST)</span>
          </div>

          <div class="product-actions mt-auto">
            <div class="qty-control">
              <button type="button" class="qty-btn" ${isOut ? 'disabled' : ''} onclick="decrementLocalQty(${product.id})"><i class="bi bi-dash"></i></button>
              <input type="text" id="qty-${product.id}" class="qty-input" value="${isOut ? 0 : 1}" readonly>
              <button type="button" class="qty-btn" ${isOut ? 'disabled' : ''} onclick="incrementLocalQty(${product.id})"><i class="bi bi-plus"></i></button>
            </div>
            <button type="button" class="btn btn-add-cart" ${isOut ? 'disabled' : ''} onclick="triggerAddToCart(${product.id})">
              <i class="bi ${isOut ? 'bi-x-circle' : 'bi-cart-plus-fill'}"></i> ${isOut ? 'Unavailable' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function incrementLocalQty(productId) {
  const el = document.getElementById(`qty-${productId}`);
  const product = getProducts().find(p => p.id === Number(productId));
  const maxStock = product && typeof product.stockCount === "number" ? product.stockCount : 999;
  if (el) {
    const next = parseInt(el.value || 1) + 1;
    if (next > maxStock) {
      showToast("Stock Limit", `Maximum ${maxStock} packs available right now.`, "info");
      return;
    }
    el.value = next;
  }
}

function decrementLocalQty(productId) {
  const el = document.getElementById(`qty-${productId}`);
  if (el) {
    const val = parseInt(el.value || 1);
    if (val > 1) {
      el.value = val - 1;
    }
  }
}

async function triggerAddToCart(productId) {
  const el = document.getElementById(`qty-${productId}`);
  const qty = el ? parseInt(el.value, 10) || 1 : 1;
  if ((await addToCart(productId, qty)) && el) {
    el.value = '1';
  }
}

// 8. Product Detail & Bulk Tier Modal (Injected Once Dynamically)
function ensureProductDetailModal() {
  if (document.getElementById("sharedProductDetailModal")) return;
  const wrapper = document.createElement("div");
  wrapper.innerHTML = `
    <div class="modal fade" id="sharedProductDetailModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div class="modal-header bg-light border-bottom">
            <h5 class="modal-title fw-bold text-dark">
              <i class="bi bi-box-seam text-success me-2"></i> Wholesale Product Specifications
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body p-4" id="sharedProductDetailBody"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper.firstElementChild);
}

async function openProductDetailModal(productId) {
  let product = null;
  try {
    const data = await apiRequest(`/api/products/${Number(productId)}`, { skipAuthRedirect: true });
    product = data.product;
  } catch {
    product = getProducts().find((p) => p.id === Number(productId));
  }
  if (!product) return;

  ensureProductDetailModal();
  const packSize = product.pack_size || product.packSize || '';
  const stockCount = typeof product.stock_count === 'number'
    ? product.stock_count
    : (typeof product.stockCount === 'number' ? product.stockCount : (product.in_stock || product.inStock ? 50 : 0));
  const isOut = product.in_stock === 0 || product.inStock === false || stockCount <= 0;
  const tier5Price = Math.round(product.price * 0.97);
  const tier10Price = Math.round(product.price * 0.93);

  const body = document.getElementById("sharedProductDetailBody");
  body.innerHTML = `
    <div class="row g-4 align-items-center">
      <div class="col-md-5">
        <div class="position-relative rounded-4 overflow-hidden border bg-light">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" class="w-100" style="height: 270px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'">
          <span class="product-badge-category">${escapeHTML(product.category)}</span>
        </div>
      </div>
      <div class="col-md-7">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="badge-bulk"><i class="bi bi-box-seam me-1"></i>Pack: ${escapeHTML(packSize)}</span>
          <span class="badge ${isOut ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'} border">
            ${isOut ? 'Out of Stock' : `Warehouse Stock: ${stockCount} Packs`}
          </span>
        </div>
        <h4 class="fw-bold text-dark mb-1">${escapeHTML(product.name)}</h4>
        <div class="text-warning small mb-2">
          <i class="bi bi-star-fill"></i> <strong class="text-dark">${product.rating}</strong>
          <span class="text-muted">(${product.reviews} verified commercial reviews)</span>
        </div>
        <p class="text-muted small mb-3">${escapeHTML(product.description)}</p>

        <div class="d-flex align-items-baseline gap-2 mb-3">
          <span class="fs-3 fw-bold text-success">${formatCurrency(product.price)}</span>
          <del class="text-muted">${formatCurrency(product.mrp)}</del>
          <span class="small text-muted">per pack</span>
        </div>

        <div class="bg-light rounded-3 p-3 border mb-3">
          <div class="fw-bold small text-dark mb-2"><i class="bi bi-graph-down-arrow text-success me-1"></i> Automatic Volume Tier Pricing</div>
          <div class="row g-2 text-center small">
            <div class="col-4">
              <div class="p-2 bg-white rounded border">
                <div class="text-muted">1 - 4 Packs</div>
                <strong class="text-dark">${formatCurrency(product.price)}</strong>
              </div>
            </div>
            <div class="col-4">
              <div class="p-2 bg-white rounded border border-success-subtle">
                <div class="text-success fw-semibold">5 - 9 Packs (3% Off)</div>
                <strong class="text-success">${formatCurrency(tier5Price)}</strong>
              </div>
            </div>
            <div class="col-4">
              <div class="p-2 bg-white rounded border border-success">
                <div class="text-success fw-bold">10+ Packs (7% Off)</div>
                <strong class="text-success">${formatCurrency(tier10Price)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="d-flex gap-2 align-items-center">
          <div class="input-group" style="width: 140px;">
            <span class="input-group-text bg-light small">Qty</span>
            <input type="number" id="modalDetailQty" class="form-control text-center fw-bold" value="1" min="1" max="${Math.max(1, stockCount)}" ${isOut ? 'disabled' : ''}>
          </div>
          <button type="button" class="btn btn-primary-green flex-grow-1 fw-bold" ${isOut ? 'disabled' : ''} onclick="addFromDetailModal(${product.id})">
            <i class="bi bi-cart-plus-fill me-1"></i> ${isOut ? 'Currently Out of Stock' : 'Add Bulk Quantity to Cart'}
          </button>
        </div>
      </div>
    </div>
  `;

  bootstrap.Modal.getOrCreateInstance(document.getElementById("sharedProductDetailModal")).show();
}

async function addFromDetailModal(productId) {
  const qtyInput = document.getElementById("modalDetailQty");
  const qty = qtyInput ? parseInt(qtyInput.value, 10) || 1 : 1;
  if (await addToCart(productId, qty)) {
    const modal = bootstrap.Modal.getInstance(document.getElementById("sharedProductDetailModal"));
    if (modal) modal.hide();
  }
}

// 9. Reusable GST Invoice & Order Detail Modal
function ensureInvoiceModal() {
  if (document.getElementById("sharedInvoiceModal")) return;
  const wrapper = document.createElement("div");
  wrapper.innerHTML = `
    <div class="modal fade" id="sharedInvoiceModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg rounded-4">
          <div class="modal-header bg-light border-bottom no-print">
            <h5 class="modal-title fw-bold text-dark">
              <i class="bi bi-receipt-cutoff text-success me-2"></i> Wholesale Tax Invoice & Consignment Details
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body p-4" id="sharedInvoiceBody"></div>
          <div class="modal-footer bg-light border-top no-print">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
            <button type="button" class="btn btn-primary-green fw-bold" onclick="window.print()">
              <i class="bi bi-printer me-1"></i> Print / Save PDF Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper.firstElementChild);
}

async function openInvoiceModal(orderIdOrObj) {
  let order = typeof orderIdOrObj === 'object' && orderIdOrObj !== null ? orderIdOrObj : null;
  if (!order) {
    try {
      const data = await apiRequest(`/api/orders/${encodeURIComponent(orderIdOrObj)}`, { skipAuthRedirect: true });
      order = data.order;
    } catch {
      order = getOrders().find((o) => (o.order_id || o.orderId) === orderIdOrObj);
    }
  }
  if (!order) {
    showToast("Order Not Found", `Could not locate order ${orderIdOrObj}.`, "danger");
    return;
  }

  ensureInvoiceModal();
  const orderId = order.order_id || order.orderId;
  const orderDate = order.order_date || order.date || '';
  const itemsCount = order.items_count ?? order.itemsCount ?? 1;
  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = typeof order.subtotal === "number"
    ? order.subtotal
    : (items.length > 0 ? items.reduce((s, i) => s + i.price * i.quantity, 0) : order.total);
  const tierDiscount = order.tier_discount ?? order.tierDiscount ?? 0;
  const couponDiscount = order.coupon_discount ?? order.couponDiscount ?? 0;
  const couponCode = order.coupon_code || order.couponCode || 'DISCOUNT';
  const gstAmount = typeof (order.gst_amount ?? order.gstAmount) === "number"
    ? (order.gst_amount ?? order.gstAmount)
    : Math.round((subtotal - tierDiscount - couponDiscount) * 0.05);
  const shippingFee = typeof (order.shipping_fee ?? order.shippingFee) === "number"
    ? (order.shipping_fee ?? order.shippingFee)
    : 0;

  const itemsHTML = items.length > 0
    ? items.map((item, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <div class="fw-bold text-dark">${escapeHTML(item.name)}</div>
            <small class="text-muted">${escapeHTML(item.packSize || 'Bulk Pack')}</small>
          </td>
          <td class="text-center">${item.quantity}</td>
          <td class="text-end">${formatCurrency(item.price)}</td>
          <td class="text-end fw-bold">${formatCurrency(item.price * item.quantity)}</td>
        </tr>
      `).join("")
    : `
        <tr>
          <td>1</td>
          <td>Consolidated Bulk Grocery Consignment (${order.itemsCount || 1} packs)</td>
          <td class="text-center">${order.itemsCount || 1}</td>
          <td class="text-end">-</td>
          <td class="text-end fw-bold">${formatCurrency(subtotal)}</td>
        </tr>
      `;

  const body = document.getElementById("sharedInvoiceBody");
  body.innerHTML = `
    <div class="d-flex flex-column flex-sm-row justify-content-between align-items-start pb-3 mb-3 border-bottom">
      <div>
        <h4 class="fw-bold text-success mb-1">BulkBasket Wholesale Supply</h4>
        <div class="small text-muted">Central Grain Terminal, Wholesale Market Road, Bengaluru - 560001</div>
        <div class="small text-muted">Supplier GSTIN: <strong>29AAACB4321D1Z1</strong> • Ph: +91 98765 43210</div>
      </div>
      <div class="text-sm-end mt-2 mt-sm-0">
        <span class="badge bg-success-subtle text-success border border-success px-3 py-1 mb-1">TAX INVOICE</span>
        <div class="fw-bold text-dark">${escapeHTML(order.orderId)}</div>
        <div class="small text-muted">Order Date: ${escapeHTML(order.date)}</div>
      </div>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-md-6">
        <div class="p-3 bg-light rounded-3 border h-100">
          <div class="small text-uppercase fw-bold text-muted mb-1">Billed & Delivered To</div>
          <div class="fw-bold text-dark">${escapeHTML(order.customer)}</div>
          ${order.email ? `<div class="small text-muted">${escapeHTML(order.email)}</div>` : ''}
          ${order.phone ? `<div class="small text-muted">Ph: ${escapeHTML(order.phone)}</div>` : ''}
          ${order.address ? `<div class="small text-muted mt-1">${escapeHTML(order.address)}</div>` : ''}
          ${order.gstin ? `<div class="small text-success fw-semibold mt-1">Buyer GSTIN: ${escapeHTML(order.gstin)}</div>` : ''}
        </div>
      </div>
      <div class="col-md-6">
        <div class="p-3 bg-light rounded-3 border h-100">
          <div class="small text-uppercase fw-bold text-muted mb-1">Logistics & Payment</div>
          <div class="small mb-1"><strong>Status:</strong> ${escapeHTML(order.status)}</div>
          <div class="small mb-1"><strong>Payment Mode:</strong> ${escapeHTML(order.payment || 'UPI')}</div>
          <div class="small mb-1"><strong>Delivery Slot:</strong> ${escapeHTML(order.slot || 'Standard Commercial Dispatch')}</div>
          <div class="small"><strong>Total Units:</strong> ${order.itemsCount} Bulk Packs</div>
        </div>
      </div>
    </div>

    <div class="table-responsive mb-3">
      <table class="table table-bordered align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th style="width: 45px;">#</th>
            <th>Description</th>
            <th class="text-center" style="width: 75px;">Qty</th>
            <th class="text-end" style="width: 110px;">Unit Rate</th>
            <th class="text-end" style="width: 120px;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemsHTML}</tbody>
      </table>
    </div>

    <div class="row justify-content-end">
      <div class="col-md-6">
        <div class="bg-light p-3 rounded-3 border small">
          <div class="d-flex justify-content-between mb-1">
            <span class="text-muted">Items Gross Subtotal</span>
            <strong>${formatCurrency(subtotal)}</strong>
          </div>
          ${tierDiscount > 0 ? `
          <div class="d-flex justify-content-between mb-1 text-success">
            <span>Bulk Volume Tier Discount</span>
            <strong>-${formatCurrency(tierDiscount)}</strong>
          </div>` : ''}
          ${couponDiscount > 0 ? `
          <div class="d-flex justify-content-between mb-1 text-success">
            <span>Promo Coupon (${escapeHTML(order.couponCode || 'DISCOUNT')})</span>
            <strong>-${formatCurrency(couponDiscount)}</strong>
          </div>` : ''}
          <div class="d-flex justify-content-between mb-1">
            <span class="text-muted">GST (5% Wholesale Food Grains)</span>
            <strong>${formatCurrency(gstAmount)}</strong>
          </div>
          <div class="d-flex justify-content-between mb-2">
            <span class="text-muted">Heavy Logistics Delivery</span>
            <strong>${shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}</strong>
          </div>
          <div class="d-flex justify-content-between border-top pt-2 fs-6">
            <strong class="text-dark">Grand Total Payable</strong>
            <strong class="text-success">${formatCurrency(order.total)}</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  bootstrap.Modal.getOrCreateInstance(document.getElementById("sharedInvoiceModal")).show();
}

// 10. Policy Modal (Replaces '#' links in footers)
function openPolicyModal(type) {
  let modalEl = document.getElementById("sharedPolicyModal");
  if (!modalEl) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <div class="modal fade" id="sharedPolicyModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg rounded-4">
            <div class="modal-header bg-light border-bottom">
              <h5 class="modal-title fw-bold text-dark" id="sharedPolicyTitle"></h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body p-4 small text-muted" id="sharedPolicyBody"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper.firstElementChild);
    modalEl = document.getElementById("sharedPolicyModal");
  }

  const titleEl = document.getElementById("sharedPolicyTitle");
  const bodyEl = document.getElementById("sharedPolicyBody");
  if (type === "privacy") {
    titleEl.textContent = "BulkBasket Privacy Policy";
    bodyEl.innerHTML = `
      <p>BulkBasket collects business name, contact phone, delivery address, and optional GSTIN solely to fulfill commercial wholesale grocery orders and issue GST tax invoices.</p>
      <p class="mb-0">In this prototype environment, account, cart, and order records are persisted locally in your browser via HTML5 <code>localStorage</code> and are never transmitted to external servers.</p>
    `;
  } else {
    titleEl.textContent = "Terms of Wholesale Service";
    bodyEl.innerHTML = `
      <ul class="mb-0 ps-3 d-flex flex-column gap-2">
        <li>All staples are dispatched in sealed 5kg–50kg commercial sacks or 15L tins.</li>
        <li>Orders of ₹2,000 and above qualify for free heavy-logistics delivery within 24–48 hours.</li>
        <li>Automatic volume discounts apply per line item: 3% off on 5–9 packs and 7% off on 10+ packs.</li>
        <li>Pending consignments may be cancelled prior to dispatch from the <strong>My Orders</strong> portal.</li>
      </ul>
    `;
  }
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

// 11. Auth State Rendering (Handled by js/api.js updateNavbar & logout)
function checkAuthState() {
  if (typeof updateNavbar === 'function') {
    updateNavbar();
  }
}

function logoutUser() {
  if (typeof logout === 'function') {
    logout();
  }
}

// Document Ready Bootstrap
document.addEventListener("DOMContentLoaded", () => {
  // Wire footer policy links automatically across all pages
  document.querySelectorAll(".footer-bottom a").forEach(link => {
    const label = link.textContent.trim().toLowerCase();
    if (label.includes("privacy")) {
      link.addEventListener("click", (e) => { e.preventDefault(); openPolicyModal("privacy"); });
    } else if (label.includes("terms")) {
      link.addEventListener("click", (e) => { e.preventDefault(); openPolicyModal("terms"); });
    }
  });
});
