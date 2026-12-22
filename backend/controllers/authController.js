const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if ((process.env.NODE_ENV || 'development') !== 'production') {
    return 'dev-only-jwt-secret-change-me';
  }
  throw new Error('JWT_SECRET environment variable is required in production.');
};

const generateToken = (id, role = 'student') => {
  return jwt.sign({ id, role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @desc    Register a new student
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, college, department, graduation_year } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields: name, email, password, and phone number.' });
    }

    // Check if user already exists
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'An account with this email address already exists. Please login instead.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, phone, college, department, graduation_year) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.toLowerCase().trim(),
        hashedPassword,
        phone.trim(),
        college ? college.trim() : null,
        department ? department.trim() : null,
        graduation_year ? parseInt(graduation_year, 10) : null
      ]
    );

    const token = generateToken(result.insertId, 'student');

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to Final Year Project Hub.',
      token,
      user: {
        id: result.insertId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        college,
        department,
        graduation_year
      }
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({ success: false, message: 'Server error during registration.', error: error.message });
  }
};

// @desc    Login student
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter both email and password.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, name, email, password, phone, college, department, graduation_year, is_active FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. No user found with this email.' });
    }

    const user = rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user.id, 'student');

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        college: user.college,
        department: user.department,
        graduation_year: user.graduation_year
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login.', error: error.message });
  }
};

// @desc    Get Current Logged in User Profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, phone, college, department, graduation_year, profile_image, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Get order stats for dashboard
    const [orderStats] = await pool.execute(
      `SELECT 
        COUNT(*) as total_orders,
        SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified_orders,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_orders
       FROM orders WHERE user_id = ?`,
      [req.user.id]
    );

    return res.json({
      success: true,
      user: rows[0],
      stats: orderStats[0] || { total_orders: 0, verified_orders: 0, pending_orders: 0 }
    });
  } catch (error) {
    console.error('GetMe Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching user profile.' });
  }
};

// @desc    Update User Profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, college, department, graduation_year } = req.body;

    await pool.execute(
      `UPDATE users 
       SET name = ?, phone = ?, college = ?, department = ?, graduation_year = ? 
       WHERE id = ?`,
      [
        name ? name.trim() : req.user.name,
        phone ? phone.trim() : req.user.phone,
        college ? college.trim() : req.user.college,
        department ? department.trim() : req.user.department,
        graduation_year ? parseInt(graduation_year, 10) : req.user.graduation_year,
        req.user.id
      ]
    );

    const [updated] = await pool.execute(
      'SELECT id, name, email, phone, college, department, graduation_year FROM users WHERE id = ?',
      [req.user.id]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: updated[0]
    });
  } catch (error) {
    console.error('UpdateProfile Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
};

// @desc    Forgot Password - Generate Reset Token
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide your registered email address.' });
    }

    const [users] = await pool.execute('SELECT id, name, email FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (users.length === 0) {
      // Security practice: Return success message even if email not found to prevent user enumeration
      return res.json({
        success: true,
        message: 'If this email is registered in our system, you will receive password reset instructions.'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    await pool.execute(
      'UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?',
      [resetToken, expiry, users[0].id]
    );

    // In local/demo environment, we also return the reset token directly so testing can be easily done without SMTP server
    return res.json({
      success: true,
      message: 'Password reset link generated. Reset instructions have been sent.',
      resetToken // Convenience for local testing
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({ success: false, message: 'Server error processing password reset.' });
  }
};

// @desc    Reset Password with Token
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    const [users] = await pool.execute(
      'SELECT id FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()',
      [resetToken]
    );

    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.execute(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?',
      [hashedPassword, users[0].id]
    );

    return res.json({
      success: true,
      message: 'Your password has been successfully reset! You can now login with your new password.'
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({ success: false, message: 'Server error resetting password.' });
  }
};
