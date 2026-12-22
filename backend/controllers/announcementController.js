const {
  getAnnouncementSettings,
  updateAnnouncementSettings,
  resetAnnouncementSettings,
  DEFAULT_ANNOUNCEMENT_SETTINGS,
} = require('../utils/announcementSettings');

const handleError = (res, label, error) => {
  if (error?.status === 400) {
    return res.status(400).json({
      success: false,
      message: error.message,
      field: error.field,
    });
  }
  console.error(`${label} Error:`, error);
  return res.status(500).json({ success: false, message: `Unable to ${label.toLowerCase()}.` });
};

// @desc    Get announcement bar settings
// @route   GET /api/admin/announcement-settings
// @access  Private (admin)
exports.getAnnouncementSettings = async (req, res) => {
  try {
    return res.json({ success: true, settings: await getAnnouncementSettings() });
  } catch (error) {
    return handleError(res, 'Get announcement settings', error);
  }
};

// @desc    Update announcement bar settings
// @route   PUT /api/admin/announcement-settings
// @access  Private (admin)
exports.putAnnouncementSettings = async (req, res) => {
  try {
    const settings = await updateAnnouncementSettings(req.body || {});
    return res.json({ success: true, message: 'Announcement bar settings saved.', settings });
  } catch (error) {
    return handleError(res, 'Save announcement settings', error);
  }
};

// @desc    Restore announcement bar defaults
// @route   POST /api/admin/announcement-settings/reset
// @access  Private (admin)
exports.resetAnnouncementSettings = async (req, res) => {
  try {
    const settings = await resetAnnouncementSettings();
    return res.json({ success: true, message: 'Announcement bar restored to defaults.', settings });
  } catch (error) {
    return handleError(res, 'Reset announcement settings', error);
  }
};

// Used by the admin UI to show the factory preset without an extra request.
exports.getAnnouncementDefaults = async (req, res) => (
  res.json({ success: true, defaults: DEFAULT_ANNOUNCEMENT_SETTINGS })
);
