const pool = require('../config/db');
const {
  fetchActiveDiscounts,
  resolveBestDiscount,
  originalPriceOf,
  round2,
} = require('../utils/discounts');

// Helper to generate unique order number
const generateOrderNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `S3-${dateStr}-${randomStr}`;
};

// @desc    Create an Order and Submit UPI Payment
// @route   POST /api/orders/checkout
// @access  Private (authenticated student only)
exports.checkoutOrder = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Identity never comes from the request body — only from the verified JWT.
    if (!req.user || !req.user.id) {
      await connection.rollback();
      return res.status(401).json({ success: false, message: 'Please sign in to complete your purchase.' });
    }
    const userId = req.user.id;

    const { projectId, transactionId, paymentMethod = 'Google Pay', notes = '' } = req.body;

    if (!projectId) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Project ID is required.' });
    }

    if (!transactionId || String(transactionId).trim().length < 6) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid UPI Transaction ID / UTR Number (minimum 6 characters).'
      });
    }

    // Authoritative project lookup: the price is always read from the database,
    // never from anything the browser sent.
    const [projects] = await connection.execute(
      `SELECT p.id, p.project_code, p.title, p.slug, p.price, p.original_price,
              p.category_id, p.domain_slug, c.slug AS category_slug
       FROM projects p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.is_active = 1`,
      [projectId]
    );
    if (projects.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Selected project does not exist or is inactive.' });
    }
    const project = projects[0];

    // Resolve the single best live campaign on the server. The browser never
    // supplies a price, discount or campaign — only the project identifier.
    const discounts = await fetchActiveDiscounts(connection);
    const listPrice = originalPriceOf(project);
    const best = resolveBestDiscount(discounts, project, listPrice);
    const appliedDiscount = best ? best.discount : null;
    const discountAmount = best ? best.discountAmount : 0;
    const orderAmount = best ? best.finalPrice : round2(project.price);
    const originalAmount = best ? listPrice : orderAmount;

    // Accidental double-click / repeated submission protection: return the
    // existing active order instead of creating another one for the same pair.
    const [existingOrders] = await connection.execute(
      `SELECT o.id, o.order_number, o.amount, o.original_amount, o.discount_amount,
              o.discount_id, o.discount_name, o.discount_type, o.discount_value, o.discount_percent,
              o.status, o.created_at,
              pay.transaction_id, pay.payment_status
       FROM orders o
       LEFT JOIN payments pay ON pay.order_id = o.id
       WHERE o.user_id = ? AND o.project_id = ? AND o.status IN ('pending', 'verified')
       ORDER BY o.id DESC
       LIMIT 1`,
      [userId, project.id]
    );
    if (existingOrders.length > 0) {
      await connection.rollback();
      const existing = existingOrders[0];
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'You already have an active order for this project. Showing your existing order.',
        order: {
          id: existing.id,
          orderNumber: existing.order_number,
          projectTitle: project.title,
          projectCode: project.project_code,
          amount: existing.amount,
          originalAmount: existing.original_amount,
          discountAmount: existing.discount_amount,
          discountName: existing.discount_name,
          status: existing.status,
          paymentStatus: existing.payment_status || 'pending',
          transactionId: existing.transaction_id,
          createdAt: existing.created_at
        }
      });
    }

    // A UTR can only ever be submitted once (payments.transaction_id is UNIQUE).
    const [existingTx] = await connection.execute(
      'SELECT id, order_id FROM payments WHERE transaction_id = ?',
      [String(transactionId).trim()]
    );
    if (existingTx.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'This UPI Transaction ID / UTR has already been submitted for an order. Please double-check your payment receipt or contact support.'
      });
    }

    let screenshotUrl = '/uploads/screenshots/placeholder-receipt.png';
    if (req.file) {
      screenshotUrl = `/uploads/screenshots/${req.file.filename}`;
    }

    const orderNumber = generateOrderNumber();

    // New orders always start as pending. Payment is never marked as paid here.
    // The discount snapshot is copied now so later campaign edits, expiry or
    // deletion can never change what the student agreed to pay.
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
         order_number, user_id, project_id, amount, original_amount, discount_amount,
         discount_id, discount_name, discount_type, discount_value, discount_percent,
         status, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        orderNumber, userId, project.id, orderAmount, originalAmount, discountAmount,
        appliedDiscount?.id || null,
        appliedDiscount?.name || null,
        appliedDiscount?.type || null,
        appliedDiscount ? appliedDiscount.value : null,
        appliedDiscount ? round2(best.discountPercent) : null,
        String(notes).slice(0, 1000),
      ]
    );
    const orderId = orderResult.insertId;

    await connection.execute(
      `INSERT INTO payments (order_id, user_id, transaction_id, payment_method, screenshot_url, amount, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [orderId, userId, String(transactionId).trim(), paymentMethod, screenshotUrl, orderAmount]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Order submitted successfully! Your payment is pending admin verification.',
      order: {
        id: orderId,
        orderNumber,
        projectTitle: project.title,
        projectCode: project.project_code,
        projectId: project.id,
        amount: orderAmount,
        originalAmount,
        discountAmount,
        discountId: appliedDiscount?.id || null,
        discountName: appliedDiscount?.name || null,
        discountType: appliedDiscount?.type || null,
        discountValue: appliedDiscount ? appliedDiscount.value : null,
        discountPercent: appliedDiscount ? round2(best.discountPercent) : null,
        status: 'pending',
        paymentStatus: 'pending',
        transactionId: String(transactionId).trim(),
        createdAt: new Date()
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error('Checkout Error:', error);
    return res.status(500).json({ success: false, message: 'Server error processing your order.', error: error.message });
  } finally {
    connection.release();
  }
};

// @desc    Get Current Student's Orders
// @route   GET /api/orders/my-orders
// @access  Private (Student)
exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    const [orders] = await pool.execute(
      `SELECT
        o.id as order_id, o.order_number, o.amount, o.original_amount, o.discount_amount,
        o.discount_id, o.discount_name, o.discount_type, o.discount_value, o.discount_percent,
        o.status as order_status, o.created_at,
        p.id as project_id, p.project_code, p.title as project_title, p.slug as project_slug,
        p.technology, p.ieee_year, p.base_paper_url, p.demo_video_url,
        pay.id as payment_id, pay.transaction_id, pay.payment_method,
        pay.screenshot_url, pay.payment_status, pay.rejection_reason, pay.verified_at,
        inv.id as invoice_id, inv.invoice_number, inv.invoice_date
       FROM orders o
       JOIN projects p ON o.project_id = p.id
       LEFT JOIN payments pay ON o.id = pay.order_id
       LEFT JOIN invoices inv ON inv.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.id DESC`,
      [userId]
    );

    return res.json({ success: true, orders });
  } catch (error) {
    console.error('GetMyOrders Error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching student orders.' });
  }
};

// @desc    Get Specific Order by Order Number or ID (owner only)
// @route   GET /api/orders/:orderRef
// @access  Private (Student — own orders only)
exports.getOrderDetails = async (req, res) => {
  try {
    const { orderRef } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Please sign in to view your order.' });
    }

    const [orders] = await pool.execute(
      `SELECT
        o.id as order_id, o.order_number, o.amount, o.original_amount, o.discount_amount,
        o.discount_id, o.discount_name, o.discount_type, o.discount_value, o.discount_percent,
        o.status as order_status, o.created_at,
        u.id as user_id, u.name as student_name, u.email as student_email, u.phone as student_phone,
        p.id as project_id, p.project_code, p.title as project_title, p.slug as project_slug,
        p.technology, p.price, p.short_description,
        p.ieee_year, p.base_paper_url, p.demo_video_url,
        pay.transaction_id, pay.payment_method, pay.screenshot_url,
        pay.payment_status, pay.verified_at, pay.rejection_reason,
        inv.id as invoice_id, inv.invoice_number, inv.invoice_date
       FROM orders o
       JOIN users u ON o.user_id = u.id
       JOIN projects p ON o.project_id = p.id
       LEFT JOIN payments pay ON o.id = pay.order_id
       LEFT JOIN invoices inv ON inv.order_id = o.id
       WHERE (o.order_number = ? OR o.id = ?) AND o.user_id = ?`,
      [orderRef, isNaN(orderRef) ? 0 : parseInt(orderRef, 10), userId]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    return res.json({ success: true, order: orders[0] });
  } catch (error) {
    console.error('GetOrderDetails Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving order details.' });
  }
};
