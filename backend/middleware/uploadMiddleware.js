const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure destination directories exist
const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dest = path.join(__dirname, '../uploads/general');

    if (file.fieldname === 'invoice_logo') {
      // Company logo used by generated invoice PDFs. Stored under a dedicated
      // public folder so the browser can display it in the settings preview.
      dest = path.join(__dirname, '../uploads/invoices');
    } else if (['card_image', 'project_image', 'screenshots', 'gallery_image'].includes(file.fieldname)) {
      dest = path.join(__dirname, '../uploads/images');
    } else if (file.fieldname === 'video_file') {
      dest = path.join(__dirname, '../uploads/videos');
    } else if (file.fieldname === 'screenshot' || req.baseUrl.includes('orders') || req.baseUrl.includes('payments')) {
      dest = path.join(__dirname, '../uploads/screenshots');
    } else if (file.fieldname === 'base_paper' || (file.mimetype === 'application/pdf' && req.baseUrl.includes('projects'))) {
      dest = path.join(__dirname, '../uploads/papers');
    } else if (['source_code', 'project_zip', 'source_files'].includes(file.fieldname)) {
      dest = path.join(__dirname, '../uploads/code');
    }

    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${file.fieldname}-${cleanName}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|webp/;
  const allowedDocTypes = /pdf/;
  const allowedVideoTypes = /mp4|webm|ogg|mov/;
  const imageFields = ['screenshot', 'card_image', 'project_image', 'screenshots', 'gallery_image', 'invoice_logo'];

  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

  if (imageFields.includes(file.fieldname)) {
    if (allowedImageTypes.test(ext) || file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Only JPG, PNG and WEBP image files are allowed.'), false);
  }

  if (file.fieldname === 'video_file') {
    if (allowedVideoTypes.test(ext) || file.mimetype.startsWith('video/')) {
      return cb(null, true);
    }
    return cb(new Error('Only MP4, WEBM, OGG and MOV video files are allowed.'), false);
  }

  if (file.fieldname === 'base_paper') {
    if (allowedDocTypes.test(ext) || file.mimetype === 'application/pdf') {
      return cb(null, true);
    }
    return cb(new Error('Only PDF documents are allowed for IEEE Base Papers!'), false);
  }

  if (file.fieldname === 'source_code' || file.fieldname === 'project_zip') {
    const isZip = ext === 'zip'
      || file.mimetype === 'application/zip'
      || file.mimetype === 'application/x-zip-compressed';
    if (isZip) return cb(null, true);
    return cb(new Error('The source code package must be a ZIP archive.'), false);
  }

  if (file.fieldname === 'source_files') {
    // Frontend, backend, database, config and documentation files.
    const allowedSourceExt = /^(zip|sql|pdf|txt|md|json|ya?ml|env|properties|js|jsx|ts|tsx|php|py|java|cpp|c|h|hpp|cs|html|htm|css|scss|xml|gradle|sh|doc|docx|ppt|pptx|csv)$/;
    if (allowedSourceExt.test(ext)) return cb(null, true);
    return cb(new Error('Unsupported project file type in the source package.'), false);
  }

  // General fallback
  cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    // Source packages are larger than images; allow up to 100 MB per file.
    fileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 100 * 1024 * 1024
  },
  fileFilter
});

module.exports = upload;
