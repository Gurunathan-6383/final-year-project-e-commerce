const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Admin-managed settings (announcement bar, invoice details, etc.) must appear
// on the next public page load. ETag-based 304 responses can keep stale values
// in the browser, so the API opts out of conditional caching entirely.
app.set('etag', false);

const { runMigrations } = require('./utils/migrate');
const { testConnection, dbConfig } = require('./config/db');
const { UPLOAD_ROOT, ensureDir, syncBundledUploads } = require('./config/uploads');
const PORT = process.env.PORT || 5000;

// CORS: allow configured frontend origins plus local development.
const configuredOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const defaultDevOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

const allowedOrigins = new Set([...configuredOrigins, ...defaultDevOrigins]);
const allowAllOrigins = configuredOrigins.length === 0;

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server / curl / health checks with no Origin header.
    if (!origin) return callback(null, true);

    const normalized = origin.replace(/\/+$/, '');
    if (allowAllOrigins) return callback(null, true);
    if (allowedOrigins.has(normalized)) return callback(null, true);

    // Allow Vercel preview deployments for this project when a base origin is configured.
    const isVercelPreview = /\.vercel\.app$/i.test(normalized)
      && configuredOrigins.some((allowed) => /\.vercel\.app$/i.test(allowed) || allowed.includes('vercel.app'));
    if (isVercelPreview) return callback(null, true);

    return callback(new Error(`CORS origin not allowed: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve public uploads (images, screenshots, base papers). Private source
// packages live in uploads/code and support attachments live in uploads/support;
// neither may be reachable directly. They are streamed only by authenticated
// endpoints that re-check the student's identity and verified purchase.
syncBundledUploads();

app.use('/uploads', (req, res, next) => {
  const relative = path.posix.normalize(String(req.path || '').replace(/\\/g, '/').replace(/^\/+/, ''));
  const isPrivate = ['code', 'support'].some(
    (folder) => relative === folder || relative.startsWith(`${folder}/`)
  );
  if (isPrivate) {
    return res.status(404).json({ success: false, message: 'Not found.' });
  }
  return next();
}, express.static(ensureDir(UPLOAD_ROOT)));

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/invoices', require('./routes/invoiceRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/support', require('./routes/supportRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/enquiries', require('./routes/enquiryRoutes'));
app.use('/api/settings', require('./routes/settingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Health check endpoint - verifies real DB connectivity and reports actual config.
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Final Year E-Commerce API',
    database: {
      configured: dbConfig.dbName,
      connected: false,
    },
  };

  try {
    await testConnection();
    health.database.connected = true;
    return res.status(200).json(health);
  } catch (error) {
    health.status = 'degraded';
    health.database.connected = false;
    health.database.error = error.message;
    return res.status(503).json(health);
  }
});

// Global 404 handler for unmatched API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: `API Endpoint not found: ${req.method} ${req.originalUrl}` });
  }
  next();
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  const status = err.status || (String(err.message || '').startsWith('CORS origin not allowed') ? 403 : 500);
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

runMigrations()
  .catch((error) => console.error('Database migration warning:', error.message))
  .finally(() => {
    app.listen(PORT, () => {
      console.log('=======================================================');
      console.log(`Final Year E-Commerce API running on port ${PORT}`);
      console.log(`Base URL: http://localhost:${PORT}/api`);
      console.log(`Uploads directory: http://localhost:${PORT}/uploads`);
      console.log(`Configured database: ${dbConfig.dbName}`);
      console.log('=======================================================');
    });
  });
