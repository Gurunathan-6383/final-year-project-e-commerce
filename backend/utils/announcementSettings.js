const pool = require('../config/db');

/**
 * Public announcement bar configuration.
 *
 * These keys live in the existing `site_settings` table with an `announcement_`
 * prefix so they never collide with general website or invoice settings. The
 * public `/api/settings` endpoint reads the same values, which means saving in
 * the admin dashboard updates the live website immediately without a rebuild.
 */
const DEFAULT_ANNOUNCEMENT_SETTINGS = Object.freeze({
  announcement_enabled: '1',
  announcement_text: '🚀 IEEE Projects 2026–2027 • Final Year Projects • Research & Publications • Guided Execution Support',
  announcement_background: '#0f172a',
  announcement_text_color: '#f8fafc',
  announcement_font_size: '12',
  announcement_speed: '35',
  announcement_direction: 'ltr',
});

const DESCRIPTIONS = Object.freeze({
  announcement_enabled: 'Show or hide the public scrolling announcement bar',
  announcement_text: 'Message displayed in the public scrolling announcement bar',
  announcement_background: 'Background colour of the announcement bar',
  announcement_text_color: 'Text colour of the announcement bar',
  announcement_font_size: 'Announcement text size in pixels',
  announcement_speed: 'Seconds taken for one complete scroll (lower is faster)',
  announcement_direction: 'Scroll direction: ltr or rtl',
});

const SETTING_KEYS = Object.keys(DEFAULT_ANNOUNCEMENT_SETTINGS);
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const LIMITS = Object.freeze({
  text: 2000,
  fontSize: { min: 10, max: 24 },
  speed: { min: 8, max: 120 },
});

const clean = (value) => (value === null || value === undefined ? '' : String(value));

const validationError = (message, field, status = 400) => (
  Object.assign(new Error(message), { field, status })
);

const normalizeHex = (value, field) => {
  const raw = clean(value).trim();
  if (!HEX_COLOR.test(raw)) {
    throw validationError(`${field} must be a valid HEX colour such as #0f172a.`, field);
  }
  const digits = raw.slice(1);
  const expanded = digits.length === 3
    ? digits.split('').map((character) => character + character).join('')
    : digits;
  return `#${expanded.toLowerCase()}`;
};

const normalizeNumber = (value, field, { min, max }) => {
  const number = Number(clean(value).trim());
  if (!Number.isFinite(number)) {
    throw validationError(`${field} must be a number.`, field);
  }
  if (number < min || number > max) {
    throw validationError(`${field} must be between ${min} and ${max}.`, field);
  }
  return String(Math.round(number * 10) / 10);
};

const parseEnabled = (value) => {
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(clean(value).trim().toLowerCase());
};

const normalizeText = (value) => {
  const text = clean(value).trim();
  if (text.length > LIMITS.text) {
    throw validationError(`Announcement text must be ${LIMITS.text} characters or fewer.`, 'announcement_text');
  }
  return text;
};

/** Validate and whitelist the incoming admin payload. Unknown keys are ignored. */
const normalizeAnnouncementPayload = (payload = {}) => {
  const result = {};

  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_enabled')) {
    result.announcement_enabled = parseEnabled(payload.announcement_enabled) ? '1' : '0';
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_text')) {
    result.announcement_text = normalizeText(payload.announcement_text);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_background')) {
    result.announcement_background = normalizeHex(payload.announcement_background, 'announcement_background');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_text_color')) {
    result.announcement_text_color = normalizeHex(payload.announcement_text_color, 'announcement_text_color');
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_font_size')) {
    result.announcement_font_size = normalizeNumber(payload.announcement_font_size, 'Font size', LIMITS.fontSize);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_speed')) {
    result.announcement_speed = normalizeNumber(payload.announcement_speed, 'Scrolling speed', LIMITS.speed);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'announcement_direction')) {
    const direction = clean(payload.announcement_direction).trim().toLowerCase();
    if (direction !== 'ltr' && direction !== 'rtl') {
      throw validationError('Announcement direction must be ltr or rtl.', 'announcement_direction');
    }
    result.announcement_direction = direction;
  }

  return result;
};

/** Public-safe read: stored values win, with defaults for anything missing/invalid. */
const getAnnouncementSettings = async (db = pool) => {
  const [rows] = await db.execute(
    `SELECT setting_key, setting_value FROM site_settings
     WHERE setting_key LIKE 'announcement\\_%' ORDER BY id ASC`
  );

  const stored = {};
  rows.forEach((row) => { stored[row.setting_key] = clean(row.setting_value); });
  const merged = { ...DEFAULT_ANNOUNCEMENT_SETTINGS, ...stored };

  const fallbackHex = (value, fallback) => (
    HEX_COLOR.test(clean(value).trim()) ? normalizeHex(value, 'announcement') : fallback
  );
  const fallbackNumber = (value, fallback, limits) => {
    try { return normalizeNumber(value, 'announcement', limits); } catch { return fallback; }
  };

  return Object.freeze({
    announcement_enabled: parseEnabled(merged.announcement_enabled) ? '1' : '0',
    announcement_text: clean(merged.announcement_text).trim() || DEFAULT_ANNOUNCEMENT_SETTINGS.announcement_text,
    announcement_background: fallbackHex(merged.announcement_background, DEFAULT_ANNOUNCEMENT_SETTINGS.announcement_background),
    announcement_text_color: fallbackHex(merged.announcement_text_color, DEFAULT_ANNOUNCEMENT_SETTINGS.announcement_text_color),
    announcement_font_size: fallbackNumber(merged.announcement_font_size, DEFAULT_ANNOUNCEMENT_SETTINGS.announcement_font_size, LIMITS.fontSize),
    announcement_speed: fallbackNumber(merged.announcement_speed, DEFAULT_ANNOUNCEMENT_SETTINGS.announcement_speed, LIMITS.speed),
    announcement_direction: merged.announcement_direction === 'rtl' ? 'rtl' : 'ltr',
  });
};

/** Persist only validated, known announcement keys. */
const updateAnnouncementSettings = async (payload, db = pool) => {
  const updates = Object.entries(normalizeAnnouncementPayload(payload));
  for (const [key, value] of updates) {
    await db.execute(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES (?, ?, 'announcement', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), setting_group = 'announcement'`,
      [key, value, DESCRIPTIONS[key]]
    );
  }
  return getAnnouncementSettings(db);
};

/** Seed missing keys once; existing installations keep any customised values. */
const seedAnnouncementSettings = async (db = pool) => {
  for (const [key, value] of Object.entries(DEFAULT_ANNOUNCEMENT_SETTINGS)) {
    await db.execute(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES (?, ?, 'announcement', ?)`,
      [key, value, DESCRIPTIONS[key]]
    );
  }
};

const resetAnnouncementSettings = async (db = pool) => (
  updateAnnouncementSettings(DEFAULT_ANNOUNCEMENT_SETTINGS, db)
);

module.exports = {
  DEFAULT_ANNOUNCEMENT_SETTINGS,
  SETTING_KEYS,
  DESCRIPTIONS,
  LIMITS,
  getAnnouncementSettings,
  updateAnnouncementSettings,
  seedAnnouncementSettings,
  resetAnnouncementSettings,
  normalizeAnnouncementPayload,
};
