/**
 * Audit every uploaded file referenced by the database against UPLOAD_ROOT.
 * Reports missing images, PDFs and private files without modifying anything.
 *
 * Usage:
 *   node backend/scripts/audit-uploads.js
 *   TARGET_DB_HOST=... TARGET_DB_USER=... TARGET_DB_PASSWORD=... node backend/scripts/audit-uploads.js
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const { UPLOAD_ROOT } = require('../config/uploads');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const useTarget = Boolean(process.env.TARGET_DB_HOST);
const caPath = process.env.TARGET_DB_SSL_CA_PATH || process.env.DB_SSL_CA_PATH;
const cfg = {
  host: useTarget ? process.env.TARGET_DB_HOST : (process.env.SOURCE_DB_HOST || process.env.DB_HOST || 'localhost'),
  port: Number(useTarget ? (process.env.TARGET_DB_PORT || 4000) : (process.env.SOURCE_DB_PORT || process.env.DB_PORT || 3306)),
  user: useTarget ? process.env.TARGET_DB_USER : (process.env.SOURCE_DB_USER || process.env.DB_USER || 'root'),
  password: useTarget ? process.env.TARGET_DB_PASSWORD : (process.env.SOURCE_DB_PASSWORD ?? process.env.DB_PASSWORD ?? ''),
  database: useTarget ? (process.env.TARGET_DB_NAME || process.env.DB_NAME || 'final_year_ecommerce') : (process.env.SOURCE_DB_NAME || process.env.DB_NAME || 's3_technologies'),
};
if (useTarget) {
  if (caPath) {
    const resolved = path.resolve(caPath);
    if (!fs.existsSync(resolved)) throw new Error(`CA certificate not found: ${resolved}`);
    cfg.ssl = { ca: fs.readFileSync(resolved, 'utf8'), minVersion: 'TLSv1.2', rejectUnauthorized: true };
  } else {
    cfg.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  }
}

const q = (s) => '`' + String(s).replace(/`/g, '``') + '`';
const toRelative = (url) => String(url || '').trim().replace(/^\/+/, '').replace(/^uploads\//i, '');

async function main() {
  const conn = await mysql.createConnection(cfg);
  const refs = new Map();

  const add = (type, ref, owner) => {
    if (!ref) return;
    const relative = toRelative(ref);
    if (!relative || /^https?:\/\//i.test(relative)) return;
    const key = relative.replace(/\\/g, '/');
    if (!refs.has(key)) refs.set(key, { url: key, types: new Set(), owners: [] });
    const item = refs.get(key);
    item.types.add(type);
    if (owner && item.owners.length < 3) item.owners.push(owner);
  };

  const [projects] = await conn.query('SELECT id, project_code, image_url, base_paper_url FROM projects');
  for (const p of projects) {
    add('image', p.image_url, `${p.project_code || p.id}`);
    add('pdf', p.base_paper_url, `${p.project_code || p.id}`);
  }
  for (const [table, column, type] of [
    ['project_files', 'file_path', 'project_file'],
    ['orders', 'screenshot_url', 'screenshot'],
    ['support_messages', 'attachment_path', 'support_attachment'],
  ]) {
    try {
      const [rows] = await conn.query(`SELECT ${q(column)} AS val, id FROM ${q(table)} WHERE ${q(column)} IS NOT NULL`);
      for (const r of rows) add(type, r.val, `${table}#${r.id}`);
    } catch { /* column/table absent */ }
  }
  try {
    const [rows] = await conn.query(
      "SELECT setting_key, setting_value, id FROM site_settings WHERE setting_key LIKE '%logo%' OR setting_key LIKE '%image%' OR setting_key LIKE '%path%' OR setting_key LIKE '%banner%'"
    );
    for (const r of rows) add('setting', r.setting_value, `${r.setting_key}`);
  } catch { /* table absent */ }

  let present = 0;
  const missing = [];
  for (const item of refs.values()) {
    const abs = path.join(UPLOAD_ROOT, item.url);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile() && fs.statSync(abs).size > 0) present++;
    else missing.push({ ...item, types: [...item.types] });
  }

  console.log(`Database: ${cfg.host}:${cfg.port}/${cfg.database}`);
  console.log(`Uploads root: ${UPLOAD_ROOT}`);
  console.log(`Referenced files: ${refs.size} | Present: ${present} | Missing: ${missing.length}`);
  missing.forEach((m) => console.log(`  MISSING [${m.types.join(',')}] ${m.url} (${m.owners.join(', ')})`));

  await conn.end();
  if (missing.length > 0) process.exitCode = 2;
}

main().catch((err) => { console.error('Upload audit failed:', err.message); process.exit(1); });
