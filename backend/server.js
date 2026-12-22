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
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // Allow local frontend during development
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve public uploads (images, screenshots, base papers). Private source
// packages live in uploads/code and support attachments live in uploads/support;
// neither may be reachable directly. They are streamed only by authenticated
// endpoints that re-check the student's identity and verified purchase.
app.use('/uploads', (req, res, next) => {
  const relative = path.posix.normalize(String(req.path || '').replace(/\\/g, '/').replace(/^\/+/, ''));
  const isPrivate = ['code', 'support'].some(
    (folder) => relative === folder || relative.startsWith(`${folder}/`)
  );
  if (isPrivate) {
    return res.status(404).json({ success: false, message: 'Not found.' });
  }
  return next();
}, express.static(path.join(__dirname, 'uploads')));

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

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'S3-PRZ Research & Publications Core API Server',
    database: 's3_technologies'
  });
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
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

runMigrations()
  .catch((error) => console.error('⚠️ Database migration warning:', error.message))
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`🚀 S3-PRZ Research & Publications API running on port ${PORT}`);
      console.log(`🌐 Base URL: http://localhost:${PORT}/api`);
      console.log(`📂 Uploads directory served from: http://localhost:${PORT}/uploads`);
      console.log(`=======================================================`);
    });
  });
