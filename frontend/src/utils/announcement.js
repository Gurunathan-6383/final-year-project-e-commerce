/**
 * Shared announcement-bar contract between the public header, the admin
 * preview and the settings form. Values mirror backend/utils/announcementSettings.js.
 */
export const ANNOUNCEMENT_DEFAULTS = Object.freeze({
  announcement_enabled: '1',
  announcement_text: '🚀 IEEE Projects 2026–2027 • Final Year Projects • Research & Publications • Guided Execution Support',
  announcement_background: '#0f172a',
  announcement_text_color: '#f8fafc',
  announcement_font_size: '12',
  announcement_speed: '35',
  announcement_direction: 'ltr',
});

export const ANNOUNCEMENT_LIMITS = Object.freeze({
  text: 2000,
  fontSize: { min: 10, max: 24 },
  speed: { min: 8, max: 120 },
});

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

const asString = (value) => (value === null || value === undefined ? '' : String(value));

export const toBool = (value) => {
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(asString(value).trim().toLowerCase());
};

export const normalizeHex = (value, fallback = ANNOUNCEMENT_DEFAULTS.announcement_background) => {
  const raw = asString(value).trim();
  if (!HEX_COLOR.test(raw)) return fallback;
  const digits = raw.slice(1);
  const expanded = digits.length === 3
    ? digits.split('').map((character) => character + character).join('')
    : digits;
  return `#${expanded.toLowerCase()}`;
};

const clampNumber = (value, fallback, { min, max }) => {
  const number = Number(asString(value).trim());
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number * 10) / 10));
};

/** Convert flat site settings into the typed shape used by the marquee UI. */
export const normalizeAnnouncementSettings = (settings = {}) => ({
  enabled: toBool(settings.announcement_enabled ?? ANNOUNCEMENT_DEFAULTS.announcement_enabled),
  text: asString(settings.announcement_text ?? ANNOUNCEMENT_DEFAULTS.announcement_text).trim()
    || ANNOUNCEMENT_DEFAULTS.announcement_text,
  background: normalizeHex(
    settings.announcement_background,
    ANNOUNCEMENT_DEFAULTS.announcement_background
  ),
  textColor: normalizeHex(
    settings.announcement_text_color,
    ANNOUNCEMENT_DEFAULTS.announcement_text_color
  ),
  fontSize: clampNumber(
    settings.announcement_font_size,
    Number(ANNOUNCEMENT_DEFAULTS.announcement_font_size),
    ANNOUNCEMENT_LIMITS.fontSize
  ),
  speed: clampNumber(
    settings.announcement_speed,
    Number(ANNOUNCEMENT_DEFAULTS.announcement_speed),
    ANNOUNCEMENT_LIMITS.speed
  ),
  direction: settings.announcement_direction === 'rtl' ? 'rtl' : 'ltr',
});

/** Controlled form values (strings for number inputs, boolean for the switch). */
export const toAnnouncementForm = (settings = {}) => {
  const config = normalizeAnnouncementSettings(settings);
  return {
    announcement_enabled: config.enabled,
    announcement_text: config.text,
    announcement_background: config.background,
    announcement_text_color: config.textColor,
    announcement_font_size: String(config.fontSize),
    announcement_speed: String(config.speed),
    announcement_direction: config.direction,
  };
};

/** Payload accepted by the validated admin API. */
export const toAnnouncementPayload = (settings = {}) => {
  const config = normalizeAnnouncementSettings(settings);
  return {
    announcement_enabled: config.enabled,
    announcement_text: config.text,
    announcement_background: config.background,
    announcement_text_color: config.textColor,
    announcement_font_size: config.fontSize,
    announcement_speed: config.speed,
    announcement_direction: config.direction,
  };
};

/** Client-side validation with the same rules enforced by the backend. */
export const validateAnnouncementSettings = (settings = {}) => {
  const errors = {};
  const text = asString(settings.announcement_text).trim();
  if (!text) errors.announcement_text = 'Enter the announcement message.';
  else if (text.length > ANNOUNCEMENT_LIMITS.text) {
    errors.announcement_text = `Keep the message under ${ANNOUNCEMENT_LIMITS.text} characters.`;
  }

  if (!HEX_COLOR.test(asString(settings.announcement_background).trim())) {
    errors.announcement_background = 'Enter a valid HEX background colour.';
  }
  if (!HEX_COLOR.test(asString(settings.announcement_text_color).trim())) {
    errors.announcement_text_color = 'Enter a valid HEX text colour.';
  }

  const fontSize = Number(settings.announcement_font_size);
  if (!Number.isFinite(fontSize)
      || fontSize < ANNOUNCEMENT_LIMITS.fontSize.min
      || fontSize > ANNOUNCEMENT_LIMITS.fontSize.max) {
    errors.announcement_font_size = `Font size must be ${ANNOUNCEMENT_LIMITS.fontSize.min}–${ANNOUNCEMENT_LIMITS.fontSize.max} px.`;
  }

  const speed = Number(settings.announcement_speed);
  if (!Number.isFinite(speed)
      || speed < ANNOUNCEMENT_LIMITS.speed.min
      || speed > ANNOUNCEMENT_LIMITS.speed.max) {
    errors.announcement_speed = `Speed must be ${ANNOUNCEMENT_LIMITS.speed.min}–${ANNOUNCEMENT_LIMITS.speed.max} seconds.`;
  }

  if (!['ltr', 'rtl'].includes(settings.announcement_direction)) {
    errors.announcement_direction = 'Choose a valid text direction.';
  }

  return errors;
};
