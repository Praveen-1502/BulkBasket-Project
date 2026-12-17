import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';
import db from './db.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// 17 Demo Wholesale Products matching js/script.js
const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: 'Royal Heritage Basmati Rice',
    category: 'Rice',
    packSize: '25 kg Sack',
    price: 2450,
    mrp: 2950,
    rating: 4.8,
    reviews: 142,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 85,
    description: 'Long-grain aged aromatic Basmati rice, perfect for biryanis, restaurants, and catering services.'
  },
  {
    id: 2,
    name: 'Classic Sona Masoori Rice',
    category: 'Rice',
    packSize: '25 kg Sack',
    price: 1380,
    mrp: 1650,
    rating: 4.6,
    reviews: 98,
    image: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 120,
    description: 'Lightweight and aromatic medium-grain rice, ideal for daily cafeteria, hostel, and household consumption.'
  },
  {
    id: 3,
    name: 'Wada Kolam Raw Rice',
    category: 'Rice',
    packSize: '50 kg Sack',
    price: 2400,
    mrp: 2900,
    rating: 4.7,
    reviews: 64,
    image: 'https://images.unsplash.com/photo-1568644396922-5c3bfae12521?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 40,
    description: 'Bulk commercial grade Kolam rice with superior cooking expansion and natural fluffiness.'
  },
  {
    id: 4,
    name: 'Sharbati Whole Wheat Atta',
    category: 'Wheat',
    packSize: '50 kg Sack',
    price: 1850,
    mrp: 2200,
    rating: 4.9,
    reviews: 210,
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 65,
    description: '100% pure MP Sharbati golden grains, stone-ground chakki fresh flour for soft rotis.'
  },
  {
    id: 5,
    name: 'Commercial Bakery Maida',
    category: 'Wheat',
    packSize: '25 kg Sack',
    price: 890,
    mrp: 1050,
    rating: 4.5,
    reviews: 45,
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 55,
    description: 'Super fine refined wheat flour formulated for bakeries, pizzerias, and fast food kitchens.'
  },
  {
    id: 6,
    name: 'Desi Toor Dal (Unpolished)',
    category: 'Pulses',
    packSize: '25 kg Sack',
    price: 3600,
    mrp: 4200,
    rating: 4.8,
    reviews: 178,
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 48,
    description: 'Unpolished organic yellow pigeon peas loaded with natural protein without artificial coloring.'
  },
  {
    id: 7,
    name: 'Organic Moong Dal Yellow',
    category: 'Pulses',
    packSize: '10 kg Pack',
    price: 1350,
    mrp: 1600,
    rating: 4.7,
    reviews: 82,
    image: 'https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 90,
    description: 'Split yellow moong dal, easy to digest and perfect for large scale meal preparations.'
  },
  {
    id: 8,
    name: 'Premium Kabuli Chana (Chickpeas)',
    category: 'Pulses',
    packSize: '25 kg Sack',
    price: 2950,
    mrp: 3450,
    rating: 4.6,
    reviews: 112,
    image: 'https://images.unsplash.com/photo-1585994192701-f1a505c817ea?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 38,
    description: 'Grade-A bold white chickpeas, uniform size, excellent for catering chole dishes.'
  },
  {
    id: 9,
    name: 'Refined Sunflower Cooking Oil',
    category: 'Oils',
    packSize: '15 Litre Commercial Tin',
    price: 1890,
    mrp: 2250,
    rating: 4.8,
    reviews: 310,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 110,
    description: 'High smoke-point triple refined sunflower oil enriched with Vitamins A & D.'
  },
  {
    id: 10,
    name: 'Pure Kachi Ghani Mustard Oil',
    category: 'Oils',
    packSize: '15 Litre Commercial Tin',
    price: 2150,
    mrp: 2550,
    rating: 4.7,
    reviews: 165,
    image: 'https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 75,
    description: 'Cold-pressed traditional pungent mustard oil, ideal for North & East Indian commercial curries.'
  },
  {
    id: 11,
    name: 'Salem Bold Turmeric Powder',
    category: 'Spices',
    packSize: '10 kg Pack',
    price: 1650,
    mrp: 2000,
    rating: 4.9,
    reviews: 95,
    image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 60,
    description: 'High curcumin Salem turmeric ground with zero chemicals, deep natural golden hue.'
  },
  {
    id: 12,
    name: 'Whole Kashmiri Red Chilli',
    category: 'Spices',
    packSize: '5 kg Bulk Carton',
    price: 1950,
    mrp: 2350,
    rating: 4.8,
    reviews: 130,
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 45,
    description: 'Mild heat with vibrant natural crimson red color, essential for restaurant gravies.'
  },
  {
    id: 13,
    name: 'Whole Cumin Seeds (Jeera)',
    category: 'Spices',
    packSize: '5 kg Pack',
    price: 2800,
    mrp: 3200,
    rating: 4.9,
    reviews: 88,
    image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 50,
    description: 'Clean machine-sorted aromatic cumin seeds, high essential oil retention.'
  },
  {
    id: 14,
    name: 'Sulphur-Free M-30 Refined Sugar',
    category: 'Sugar',
    packSize: '50 kg Sack',
    price: 2150,
    mrp: 2450,
    rating: 4.7,
    reviews: 240,
    image: 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 150,
    description: 'Pure sparkling white cane sugar, 100% sulphur-free, food-grade for sweet marts and cafeterias.'
  },
  {
    id: 15,
    name: 'Kolhapur Organic Jaggery Blocks',
    category: 'Sugar',
    packSize: '20 kg Box',
    price: 1250,
    mrp: 1500,
    rating: 4.8,
    reviews: 73,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 42,
    description: 'Chemical-free traditional solid jaggery blocks, rich in natural iron and minerals.'
  },
  {
    id: 16,
    name: 'California Whole Almonds (Badam)',
    category: 'Dry Fruits',
    packSize: '10 kg Bulk Box',
    price: 7200,
    mrp: 8500,
    rating: 4.9,
    reviews: 164,
    image: 'https://images.unsplash.com/photo-1508746829417-e6f548d8d6ed?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 30,
    description: 'Premium Nonpareil California almonds, crunchy, nutrient-dense wholesale pack.'
  },
  {
    id: 17,
    name: 'Premium Cashew Nuts (W320 Grade)',
    category: 'Dry Fruits',
    packSize: '10 kg Bulk Tin',
    price: 7900,
    mrp: 9200,
    rating: 4.9,
    reviews: 148,
    image: 'https://images.unsplash.com/photo-1536591375315-1988d689b147?auto=format&fit=crop&w=600&q=80',
    inStock: 1,
    stockCount: 25,
    description: 'Even-sized whole white cashews (W320), vacuum packed for sweet makers and hotels.'
  }
];

// 4 Demo Orders matching js/script.js (IDs BB-2026-9041 to BB-2026-9044)
const DEMO_ORDERS = [
  {
    order_id: 'BB-2026-9041',
    customer: 'Green Valley Hostel Mess',
    email: 'mess@greenvalley.edu',
    phone: '+91 98451 22345',
    gstin: '29AABCG1234K1Z5',
    address: 'Block C Mess Kitchen, Green Valley Campus, Bengaluru - 560064',
    slot: '05 Nov 2026 (Morning)',
    order_date: '04 Nov 2026',
    items_count: 6,
    items: [
      { id: 1, name: 'Royal Heritage Basmati Rice', packSize: '25 kg Sack', price: 2450, quantity: 3 },
      { id: 6, name: 'Desi Toor Dal (Unpolished)', packSize: '25 kg Sack', price: 3600, quantity: 2 },
      { id: 9, name: 'Refined Sunflower Cooking Oil', packSize: '15 Litre Commercial Tin', price: 1890, quantity: 1 }
    ],
    subtotal: 16440,
    tier_discount: 0,
    coupon_code: null,
    coupon_discount: 0,
    gst_amount: 822,
    shipping_fee: 0,
    total: 17262,
    status: 'Delivered',
    payment: 'UPI / Business'
  },
  {
    order_id: 'BB-2026-9042',
    customer: 'Annapurna Grand Restaurant',
    email: 'purchase@annapurnagrand.com',
    phone: '+91 98223 88910',
    gstin: '29AADCA5678M1Z2',
    address: '42 Residency Road, Central Commercial Kitchen, Bengaluru - 560025',
    slot: '05 Nov 2026 (Morning)',
    order_date: '04 Nov 2026',
    items_count: 14,
    items: [
      { id: 1, name: 'Royal Heritage Basmati Rice', packSize: '25 kg Sack', price: 2450, quantity: 6 },
      { id: 4, name: 'Sharbati Whole Wheat Atta', packSize: '50 kg Sack', price: 1850, quantity: 5 },
      { id: 9, name: 'Refined Sunflower Cooking Oil', packSize: '15 Litre Commercial Tin', price: 1890, quantity: 3 }
    ],
    subtotal: 29620,
    tier_discount: 718,
    coupon_code: null,
    coupon_discount: 0,
    gst_amount: 1445,
    shipping_fee: 0,
    total: 30347,
    status: 'Dispatched',
    payment: 'Net Banking'
  },
  {
    order_id: 'BB-2026-9043',
    customer: 'Rajesh Kirana & General Store',
    email: 'rajeshkirana@gmail.com',
    phone: '+91 96112 33445',
    gstin: '',
    address: 'Shop 12, Market Main Road, Jayanagar, Bengaluru - 560011',
    slot: '04 Nov 2026 (Afternoon)',
    order_date: '03 Nov 2026',
    items_count: 9,
    items: [
      { id: 2, name: 'Classic Sona Masoori Rice', packSize: '25 kg Sack', price: 1380, quantity: 5 },
      { id: 14, name: 'Sulphur-Free M-30 Refined Sugar', packSize: '50 kg Sack', price: 2150, quantity: 4 }
    ],
    subtotal: 15500,
    tier_discount: 207,
    coupon_code: null,
    coupon_discount: 0,
    gst_amount: 765,
    shipping_fee: 0,
    total: 16058,
    status: 'Delivered',
    payment: 'Cash on Delivery'
  },
  {
    order_id: 'BB-2026-9044',
    customer: 'Apex Educational Trust Mess (Ramesh Murthy)',
    email: 'mess@apexhostel.com',
    phone: '9845122345',
    gstin: '29AABCA9012P1Z8',
    address: 'Apex Hostel Block A, Bannerghatta Road, Bengaluru - 560076',
    slot: '06 Nov 2026 (Morning)',
    order_date: '03 Nov 2026',
    items_count: 10,
    items: [
      { id: 4, name: 'Sharbati Whole Wheat Atta', packSize: '50 kg Sack', price: 1850, quantity: 5 },
      { id: 6, name: 'Desi Toor Dal (Unpolished)', packSize: '25 kg Sack', price: 3600, quantity: 3 },
      { id: 11, name: 'Salem Bold Turmeric Powder', packSize: '10 kg Pack', price: 1650, quantity: 2 }
    ],
    subtotal: 23350,
    tier_discount: 278,
    coupon_code: null,
    coupon_discount: 0,
    gst_amount: 1154,
    shipping_fee: 0,
    total: 24226,
    status: 'Pending',
    payment: 'Net Banking / Credit'
  }
];

// 2 Demo Users matching js/script.js
const DEMO_USERS = [
  {
    name: 'Ramesh Murthy',
    email: 'mess@apexhostel.com',
    phone: '9845122345',
    businessName: 'Apex Educational Trust Mess',
    category: 'Hostel / College Mess',
    gstin: '29AABCA9012P1Z8',
    role: 'Wholesale Buyer',
    password: 'buyer123'
  },
  {
    name: 'BulkBasket Admin',
    email: 'admin@bulkbasket.com',
    phone: '9876543210',
    businessName: 'BulkBasket Central Operations',
    category: 'Operations Admin',
    gstin: '29AAACB4321D1Z1',
    role: 'Admin',
    password: 'admin123'
  }
];

function seedUsers() {
  const findUserStmt = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUserStmt = db.prepare(`
    INSERT OR IGNORE INTO users (name, email, password_hash, phone, business_name, category, gstin, role)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let inserted = 0;
  for (const user of DEMO_USERS) {
    const existing = findUserStmt.get(user.email);
    if (existing) continue;

    const passwordHash = bcrypt.hashSync(user.password, 12);
    const info = insertUserStmt.run(
      user.name,
      user.email,
      passwordHash,
      user.phone,
      user.businessName,
      user.category,
      user.gstin,
      user.role
    );
    inserted += info.changes;
  }
  return inserted;
}

function seedProducts() {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO products (id, name, category, pack_size, price, mrp, rating, reviews, image, in_stock, stock_count, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAll = db.transaction((products) => {
    let inserted = 0;
    for (const p of products) {
      const info = stmt.run(
        p.id,
        p.name,
        p.category,
        p.packSize,
        p.price,
        p.mrp,
        p.rating,
        p.reviews,
        p.image,
        p.inStock ? 1 : 0,
        p.stockCount,
        p.description
      );
      inserted += info.changes;
    }
    return inserted;
  });

  return insertAll(DEFAULT_PRODUCTS);
}

function seedOrders() {
  const findUserStmt = db.prepare('SELECT id FROM users WHERE email = ?');
  const findItemsStmt = db.prepare('SELECT 1 FROM order_items WHERE order_id = ? LIMIT 1');
  const orderStmt = db.prepare(`
    INSERT OR IGNORE INTO orders (
      order_id, user_id, customer, email, phone, gstin, address, slot, order_date,
      items_count, subtotal, tier_discount, coupon_code, coupon_discount,
      gst_amount, shipping_fee, total, status, payment
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const itemStmt = db.prepare(`
    INSERT INTO order_items (order_id, product_id, name, pack_size, price, quantity)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertAll = db.transaction((orders) => {
    let insertedOrders = 0;
    let insertedItems = 0;

    for (const o of orders) {
      const linkedUser = findUserStmt.get(o.email);
      const userId = linkedUser ? linkedUser.id : null;

      const orderInfo = orderStmt.run(
        o.order_id,
        userId,
        o.customer,
        o.email,
        o.phone,
        o.gstin,
        o.address,
        o.slot,
        o.order_date,
        o.items_count,
        o.subtotal,
        o.tier_discount,
        o.coupon_code,
        o.coupon_discount,
        o.gst_amount,
        o.shipping_fee,
        o.total,
        o.status,
        o.payment
      );

      if (orderInfo.changes > 0) {
        insertedOrders += orderInfo.changes;
        const hasItems = findItemsStmt.get(o.order_id);
        if (!hasItems) {
          for (const it of o.items) {
            const itemInfo = itemStmt.run(
              o.order_id,
              it.id,
              it.name,
              it.packSize,
              it.price,
              it.quantity
            );
            insertedItems += itemInfo.changes;
          }
        }
      }
    }

    return { insertedOrders, insertedItems };
  });

  return insertAll(DEMO_ORDERS);
}

function main() {
  console.log('Seeding BulkBasket DB...');

  let insertedUsers = 0;
  if (process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO === 'true') {
    insertedUsers = seedUsers();
  }

  const insertedProducts = seedProducts();
  const { insertedOrders, insertedItems } = seedOrders();

  console.log(
    `Seed complete. Added ${insertedUsers} user(s), ${insertedProducts} product(s), ${insertedOrders} order(s), ${insertedItems} order item(s).`
  );
}

main();
