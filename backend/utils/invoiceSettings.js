const pool = require('../config/db');

/**
 * Invoice/company configuration shown on every generated PDF.
 *
 * The defaults are copied from the live website's brand source of truth
 * (frontend/src/data/site.js) and the company details supplied by the owner.
 * No address, GST number or registration data is invented here — anything the
 * owner has not supplied is deliberately left blank for the admin to fill in
 * through Invoice settings.
 *
 * All keys use an `invoice_` prefix so they never collide with (or inherit
 * stale values from) the general website settings.
 */
const DEFAULT_INVOICE_SETTINGS = Object.freeze({
  invoice_company_name: 'S3PRZ – Research & Publications',
  invoice_company_logo: '/brand/s3prz-logo.png',
  invoice_company_website: 's3przresearch.com',
  invoice_company_email: 'info@s3przresearch.com',
  invoice_company_phone: '97893-39435',
  invoice_company_address: '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001',
  invoice_gst_number: '',
  invoice_footer_message: 'Thank you for choosing S3PRZ – Research & Publications. We appreciate your purchase.',
  invoice_number_prefix: 'INV',
  invoice_tax_enabled: '0',
  invoice_tax_name: 'GST',
  invoice_tax_percent: '0',
});

const SETTING_KEYS = Object.keys(DEFAULT_INVOICE_SETTINGS);

const clean = (value) => (value === null || value === undefined ? '' : String(value));

/** Read invoice settings as a flat object, merging stored keys over defaults. */
const getInvoiceSettings = async (db = pool) => {
  const [rows] = await db.execute(
    `SELECT setting_key, setting_value FROM site_settings
     WHERE setting_key LIKE 'invoice\\_%' ORDER BY id ASC`
  );

  const stored = {};
  rows.forEach((row) => { stored[row.setting_key] = clean(row.setting_value); });
  return { ...DEFAULT_INVOICE_SETTINGS, ...stored };
};

/** Persist only known invoice settings; unknown keys are ignored. */
const updateInvoiceSettings = async (payload, db = pool) => {
  const updates = Object.entries(payload || {})
    .filter(([key]) => SETTING_KEYS.includes(key))
    .map(([key, value]) => [key, clean(value).trim()]);

  for (const [key, value] of updates) {
    await db.execute(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES (?, ?, 'invoice', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), setting_group = 'invoice'`,
      [key, value, `Invoice and company details — ${key}`]
    );
  }
  return getInvoiceSettings(db);
};

/** Seed missing invoice keys once so the admin form is immediately usable. */
const seedInvoiceSettings = async (db = pool) => {
  for (const [key, value] of Object.entries(DEFAULT_INVOICE_SETTINGS)) {
    await db.execute(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES (?, ?, 'invoice', ?)`,
      [key, value, `Invoice and company details — ${key}`]
    );
  }
};

module.exports = {
  DEFAULT_INVOICE_SETTINGS,
  SETTING_KEYS,
  getInvoiceSettings,
  updateInvoiceSettings,
  seedInvoiceSettings,
};
