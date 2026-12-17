import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import db from './server/db.js';
import authRoutes from './server/routes/auth.js';
import productRoutes from './server/routes/products.js';
import cartRoutes from './server/routes/cart.js';
import orderRoutes from './server/routes/orders.js';
import adminRoutes from './server/routes/admin.js';
import inquiryRoutes from './server/routes/inquiries.js';
import { getJwtSecret } from './server/middleware/auth.js';

// Load env variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
// Fail fast if JWT_SECRET is missing or too short
getJwtSecret();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
app.locals.db = db;

// Middleware
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
      connectSrc: ["'self'"],
      frameSrc: ["https://www.google.com"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({ origin: true, credentials: true }));

// Health check
app.get('/api/health', (req, res) => {
  try {
    const row = db.prepare('SELECT 1 AS ok').get();
    res.json({
      status: 'ok',
      database: row && row.ok === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Product routes
app.use('/api/products', productRoutes);

// Cart routes
app.use('/api/cart', cartRoutes);

// Order routes
app.use('/api/orders', orderRoutes);

// Admin routes
app.use('/api/admin', adminRoutes);

// Inquiry routes
app.use('/api/inquiries', inquiryRoutes);

// JSON 404 for unmatched API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Handle malformed JSON payloads cleanly
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return next(err);
});

// Prevent exposing server source, config, or SQLite database files via static hosting
const BLOCKED_STATIC_PATHS = [
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/README.md',
  '/BulkBasket.zip',
];

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (
    reqPath === '/server' ||
    reqPath.startsWith('/server/') ||
    reqPath.startsWith('/node_modules/') ||
    reqPath.endsWith('.db') ||
    reqPath.endsWith('.db-wal') ||
    reqPath.endsWith('.db-shm') ||
    BLOCKED_STATIC_PATHS.some((p) => reqPath === p.toLowerCase())
  ) {
    return res.status(404).send('Not found');
  }
  return next();
});

// Static frontend (serve from project root)
const staticPath = __dirname;
app.use(express.static(staticPath));

// Fallback to index.html for SPA navigation (if needed)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(staticPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`BulkBasket server listening on http://localhost:${PORT}`);
});
