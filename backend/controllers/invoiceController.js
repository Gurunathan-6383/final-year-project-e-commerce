const path = require('path');
const pool = require('../config/db');
const { getInvoiceSettings, updateInvoiceSettings, DEFAULT_INVOICE_SETTINGS } = require('../utils/invoiceSettings');
const { ensureInvoiceForOrder, getInvoicePdf } = require('../utils/invoiceGenerator');

const parseSnapshot = (value) => {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return {}; }
};

const serialize = (row) => ({
  id: row.id,
  invoice_number: row.invoice_number,
  order_id: row.order_id,
  order_number: row.order_number,
  user_id: row.user_id,
  project_id: row.project_id,
  invoice_date: row.invoice_date,
  order_date: row.order_date,
  payment_verified_at: row.payment_verified_at,
  payment_status: row.payment_status,
  payment_method: row.payment_method,
  transaction_id: row.transaction_id,
  subtotal: Number(row.subtotal || 0),
  discount: Number(row.discount || 0),
  tax_name: row.tax_name,
  tax_percent: Number(row.tax_percent || 0),
  tax_amount: Number(row.tax_amount || 0),
  total_amount: Number(row.total_amount || 0),
  billing: parseSnapshot(row.billing_snapshot),
  project: parseSnapshot(row.project_snapshot),
  company: parseSnapshot(row.company_snapshot),
  created_at: row.created_at,
});

const findInvoice = async (id, userId = null) => {
  const params = [id];
  let ownerClause = '';
  if (userId !== null) { ownerClause = ' AND user_id = ?'; params.push(userId); }
  const [rows] = await pool.execute(`SELECT * FROM invoices WHERE id = ?${ownerClause} LIMIT 1`, params);
  return rows[0] || null;
};

const sendPdf = async (req, res, invoice, mode) => {
  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found.' });
  }
  const pdf = await getInvoicePdf(invoice);
  const safeNumber = String(invoice.invoice_number).replace(/[^A-Za-z0-9_-]/g, '-');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', pdf.length);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader(
    'Content-Disposition',
    `${mode === 'download' ? 'attachment' : 'inline'}; filename="${safeNumber}.pdf"`
  );
  return res.send(pdf);
};

// ===================================================================
// STUDENT INVOICES (authenticated, owner-only)
// ===================================================================

// @desc    List the signed-in student's invoices
// @route   GET /api/invoices
// @access  Private (student)
exports.getMyInvoices = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT * FROM invoices WHERE user_id = ? ORDER BY invoice_date DESC, id DESC`,
      [req.user.id]
    );
    return res.json({ success: true, invoices: rows.map(serialize) });
  } catch (error) {
    console.error('GetMyInvoices Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your invoices.' });
  }
};

// @desc    Get one own invoice
// @route   GET /api/invoices/:id
// @access  Private (student, owner only)
exports.getMyInvoice = async (req, res) => {
  try {
    const invoice = await findInvoice(req.params.id, req.user.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    return res.json({ success: true, invoice: serialize(invoice) });
  } catch (error) {
    console.error('GetMyInvoice Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load this invoice.' });
  }
};

exports.viewMyInvoicePdf = async (req, res) => {
  try {
    await sendPdf(req, res, await findInvoice(req.params.id, req.user.id), 'view');
  } catch (error) {
    console.error('ViewMyInvoicePdf Error:', error);
    if (!res.headersSent) return res.status(500).json({ success: false, message: 'Unable to open this invoice.' });
  }
};

exports.downloadMyInvoicePdf = async (req, res) => {
  try {
    await sendPdf(req, res, await findInvoice(req.params.id, req.user.id), 'download');
  } catch (error) {
    console.error('DownloadMyInvoicePdf Error:', error);
    if (!res.headersSent) return res.status(500).json({ success: false, message: 'Unable to download this invoice.' });
  }
};

// ===================================================================
// ADMIN INVOICES + SETTINGS
// ===================================================================

exports.getAdminInvoices = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT i.*, u.name AS student_name, u.email AS student_email
       FROM invoices i JOIN users u ON u.id = i.user_id
       ORDER BY i.invoice_date DESC, i.id DESC`
    );
    return res.json({
      success: true,
      invoices: rows.map((row) => ({ ...serialize(row), student_name: row.student_name, student_email: row.student_email })),
    });
  } catch (error) {
    console.error('GetAdminInvoices Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load invoices.' });
  }
};

exports.getAdminInvoice = async (req, res) => {
  try {
    const invoice = await findInvoice(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    return res.json({ success: true, invoice: serialize(invoice) });
  } catch (error) {
    console.error('GetAdminInvoice Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load this invoice.' });
  }
};

exports.viewAdminInvoicePdf = async (req, res) => {
  try {
    await sendPdf(req, res, await findInvoice(req.params.id), 'view');
  } catch (error) {
    console.error('ViewAdminInvoicePdf Error:', error);
    if (!res.headersSent) return res.status(500).json({ success: false, message: 'Unable to open this invoice.' });
  }
};

exports.downloadAdminInvoicePdf = async (req, res) => {
  try {
    await sendPdf(req, res, await findInvoice(req.params.id), 'download');
  } catch (error) {
    console.error('DownloadAdminInvoicePdf Error:', error);
    if (!res.headersSent) return res.status(500).json({ success: false, message: 'Unable to download this invoice.' });
  }
};

// @desc    Idempotently (re)generate the invoice for a verified order
// @route   POST /api/admin/orders/:orderId/invoice
// @access  Private (admin)
exports.ensureOrderInvoice = async (req, res) => {
  try {
    const invoice = await ensureInvoiceForOrder(req.params.orderId);
    return res.json({
      success: true,
      message: 'Invoice is ready.',
      invoice: serialize(invoice),
    });
  } catch (error) {
    if (error?.code === 'ORDER_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (error?.code === 'ORDER_NOT_VERIFIED') {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('EnsureOrderInvoice Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to generate the invoice.' });
  }
};

exports.getInvoiceSettings = async (req, res) => {
  try {
    return res.json({ success: true, settings: await getInvoiceSettings() });
  } catch (error) {
    console.error('GetInvoiceSettings Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load invoice settings.' });
  }
};

exports.putInvoiceSettings = async (req, res) => {
  try {
    const settings = await updateInvoiceSettings(req.body || {});
    return res.json({ success: true, message: 'Invoice settings saved.', settings });
  } catch (error) {
    console.error('PutInvoiceSettings Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to save invoice settings.' });
  }
};

// @desc    Upload a replacement company logo for future invoices
// @route   POST /api/admin/invoice-settings/logo
// @access  Private (admin)
exports.uploadInvoiceLogo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Please choose a logo image.' });
    const publicPath = `/uploads/invoices/${path.basename(req.file.filename)}`;
    const settings = await updateInvoiceSettings({ invoice_company_logo: publicPath });
    return res.json({ success: true, message: 'Company logo updated.', logo: publicPath, settings });
  } catch (error) {
    console.error('UploadInvoiceLogo Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to upload the logo.' });
  }
};

exports.getInvoiceDefaults = async (req, res) => (
  res.json({ success: true, defaults: DEFAULT_INVOICE_SETTINGS })
);
