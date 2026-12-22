const pool = require('../config/db');
const {
  DEFAULT_ANNOUNCEMENT_SETTINGS,
  getAnnouncementSettings,
} = require('../utils/announcementSettings');

// @desc    Get All Public Site Settings
// @route   GET /api/settings
// @access  Public
exports.getSettings = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT setting_key, setting_value, setting_group FROM site_settings');

    const settings = {};
    rows.forEach(item => {
      settings[item.setting_key] = item.setting_value;
    });

    // Provide default fallback values if any key is missing
    const defaultSettings = {
      company_name: 'Final Year Project Hub',
      company_tagline: 'Quality Projects. Real Learning. Trusted Support.',
      contact_phone: '97893-39435',
      contact_phone_alt: '+91 97893 39435',
      whatsapp_number: '919789339435',
      contact_email: process.env.CONTACT_EMAIL || 'support@example.com',
      support_email: process.env.SUPPORT_EMAIL || 'support@example.com',
      office_address: '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001',
      upi_id: process.env.COMPANY_UPI_ID || '',
      upi_number: process.env.COMPANY_UPI_PHONE || '',
      upi_payee_name: process.env.COMPANY_PAYEE_NAME || 'Project Store',
      hero_badge: 'Empowering Engineering Students with Ready-to-Use Projects',
      ...DEFAULT_ANNOUNCEMENT_SETTINGS,
    };

    // Announcement values are normalised by the shared helper so the public
    // bundle only ever receives display-safe text, colours and numbers.
    const announcement = await getAnnouncementSettings();

    // Site settings must never be cached: an admin save is expected to show up
    // on the next public page load, and a 304 would keep the old bar on screen.
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    return res.json({
      success: true,
      settings: { ...defaultSettings, ...settings, ...announcement }
    });
  } catch (error) {
    console.error('GetSettings Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving site settings.' });
  }
};
