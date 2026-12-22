const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Support attachments are private conversation material. They never live in a
// publicly served folder: every download goes through an authenticated API that
// re-checks the conversation owner. This is the equivalent of uploads/code.
const { UPLOAD_ROOT } = require('../config/uploads');
const SUPPORT_DIR = path.join(UPLOAD_ROOT, 'support');

const MAX_SUPPORT_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

// Error files and documents a student may reasonably share with the support
// team. Executable / scriptable browser formats (html, svg, js, ...) are
// deliberately excluded so an attachment can never become an XSS vector when
// previewed in a new tab.
const ALLOWED_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'webp', 'gif',
  'pdf', 'txt', 'md', 'log',
  'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv',
  'zip', 'sql', 'json',
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
]);

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
  'application/sql',
  'application/json',
]);

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      ensureDir(SUPPORT_DIR);
      cb(null, SUPPORT_DIR);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const base = path.basename(file.originalname || 'attachment', extension)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60) || 'attachment';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `support-${base}-${unique}${extension}`);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname || '').toLowerCase().replace('.', '');
  const mime = String(file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return cb(new Error('Unsupported attachment type. Allowed: JPG, PNG, WEBP, GIF, PDF, TXT, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, ZIP, SQL and JSON files.'), false);
  }

  const isImageExtension = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension);
  if (isImageExtension !== ALLOWED_IMAGE_MIMES.has(mime)) {
    return cb(new Error('The attachment extension does not match its file type.'), false);
  }

  if (!isImageExtension && !ALLOWED_DOC_MIMES.has(mime) && mime !== 'application/octet-stream') {
    return cb(new Error('Unsupported attachment type. Please upload a document, image or ZIP archive.'), false);
  }

  return cb(null, true);
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_SUPPORT_FILE_SIZE,
    files: 1,
  },
});

// Route-level wrapper: multer errors must be 4xx with a readable message, not
// the generic 500 produced by the application's centralized error handler.
const uploadSupportAttachment = (req, res, next) => {
  multerUpload.single('attachment')(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Attachment is too large. The maximum size is 20 MB.'
        : error.code === 'LIMIT_FILE_COUNT'
          ? 'Please attach only one file at a time.'
          : `Upload failed: ${error.message}`;
      return res.status(400).json({ success: false, message });
    }

    return res.status(400).json({ success: false, message: error.message || 'Invalid attachment.' });
  });
};

module.exports = { uploadSupportAttachment, SUPPORT_DIR };
