const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Verify standard student / user token
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 's3_super_secret_jwt_key_2024_secure_key');

    // Student tokens carry role "student". Without this check, any student
    // whose id also exists in the admins table could reach admin-only APIs.
    if (decoded.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Access denied: Student privileges required.' });
    }

    // Check if user exists
    const [rows] = await pool.execute('SELECT id, name, email, phone, college, department, graduation_year, is_active FROM users WHERE id = ?', [decoded.id]);
    
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }

    if (!rows[0].is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Please contact support.' });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

// Verify Admin token
const adminProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Admin access required. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 's3_super_secret_jwt_key_2024_secure_key');

    // A student token must never be accepted as an admin token just because
    // the two tables happen to share an auto-increment id.
    if (!['admin', 'superadmin'].includes(decoded.role)) {
      return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required.' });
    }

    // Verify admin credentials
    const [rows] = await pool.execute('SELECT id, name, email, role, is_active FROM admins WHERE id = ?', [decoded.id]);
    
    if (rows.length === 0) {
      return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required.' });
    }

    if (!rows[0].is_active) {
      return res.status(403).json({ success: false, message: 'Admin account is deactivated.' });
    }

    req.admin = rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired admin token.' });
  }
};

// Optional auth: attaches user if token is valid, otherwise continues
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 's3_super_secret_jwt_key_2024_secure_key');
    if (decoded.role !== 'student') return next();
    const [rows] = await pool.execute('SELECT id, name, email, phone, college, department FROM users WHERE id = ?', [decoded.id]);
    if (rows.length > 0) {
      req.user = rows[0];
    }
  } catch (err) {
    // Ignore invalid optional tokens
  }
  next();
};

module.exports = { protect, adminProtect, optionalAuth };
