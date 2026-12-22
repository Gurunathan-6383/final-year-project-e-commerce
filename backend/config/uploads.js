const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

// Render's local disk is ephemeral. Mount a Render Persistent Disk and set
// UPLOADS_DIR to its path (e.g. /opt/render/project/src/backend/uploads or
// /var/data/uploads) so uploaded images, PDFs and source packages survive
// redeploys. Local development keeps using backend/uploads by default.
const BUNDLED_UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');
const UPLOAD_ROOT = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : BUNDLED_UPLOAD_ROOT;

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
};

const uploadPath = (...segments) => path.join(UPLOAD_ROOT, ...segments);
const uploadUrl = (relativePath) => `/uploads/${String(relativePath || '').replace(/\\/g, '/').replace(/^\/+/, '')}`;

/**
 * When UPLOADS_DIR points to a persistent disk, copy committed/uploaded media
 * from the bundled backend/uploads folder into the disk on startup, without
 * overwriting files that already exist there.
 */
const syncBundledUploads = () => {
  if (path.resolve(UPLOAD_ROOT) === path.resolve(BUNDLED_UPLOAD_ROOT)) return { copied: 0 };
  if (!fs.existsSync(BUNDLED_UPLOAD_ROOT)) return { copied: 0 };
  ensureDir(UPLOAD_ROOT);

  let copied = 0;
  const walk = (srcDir, relDir = '') => {
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
      const src = path.join(srcDir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(src, rel);
      } else if (entry.isFile()) {
        const dst = path.join(UPLOAD_ROOT, rel);
        ensureDir(path.dirname(dst));
        if (!fs.existsSync(dst) || fs.statSync(dst).size === 0) {
          fs.copyFileSync(src, dst);
          copied++;
        }
      }
    }
  };
  walk(BUNDLED_UPLOAD_ROOT);
  if (copied > 0) console.log(`Seeded ${copied} uploaded file(s) into UPLOADS_DIR (${UPLOAD_ROOT}).`);
  return { copied };
};

module.exports = { BUNDLED_UPLOAD_ROOT, UPLOAD_ROOT, ensureDir, uploadPath, uploadUrl, syncBundledUploads };
