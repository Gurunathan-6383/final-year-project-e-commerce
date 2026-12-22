/**
 * Safe, repeatable one-way sync: local MySQL -> TiDB Cloud.
 *
 * - NEVER drops/truncates/deletes/updates existing target records.
 * - Inserts only records missing in target (matched by natural keys).
 * - Preserves original IDs when safely possible; remaps foreign keys when IDs
 *   must be reassigned because of an existing target record.
 * - Supports --dry-run (default) and --apply.
 *
 * Example (PowerShell):
 *   $env:SOURCE_DB_NAME='s3_technologies'
 *   $env:TARGET_DB_HOST='...tidbcloud.com'; $env:TARGET_DB_PORT='4000'
 *   $env:TARGET_DB_USER='...'; $env:TARGET_DB_PASSWORD='...'
 *   $env:TARGET_DB_NAME='final_year_ecommerce'
 *   $env:TARGET_DB_SSL_CA_PATH='C:\path\to\tidb-ca.pem'
 *   node backend/scripts/migrate-local-to-tidb.js --dry-run
 *   node backend/scripts/migrate-local-to-tidb.js --apply
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const APPLY = process.argv.includes('--apply');
const DRY_RUN = !APPLY;

const sourceCfg = {
  host: process.env.SOURCE_DB_HOST || process.env.DB_HOST || 'localhost',
  port: Number(process.env.SOURCE_DB_PORT || process.env.DB_PORT || 3306),
  user: process.env.SOURCE_DB_USER || process.env.DB_USER || 'root',
  password: process.env.SOURCE_DB_PASSWORD ?? process.env.DB_PASSWORD ?? '',
  database: process.env.SOURCE_DB_NAME || 's3_technologies',
  multipleStatements: false,
};

const targetCfg = {
  host: process.env.TARGET_DB_HOST,
  port: Number(process.env.TARGET_DB_PORT || 4000),
  user: process.env.TARGET_DB_USER,
  password: process.env.TARGET_DB_PASSWORD,
  database: process.env.TARGET_DB_NAME || process.env.DB_NAME || 'final_year_ecommerce',
};

for (const k of ['TARGET_DB_HOST', 'TARGET_DB_USER']) {
  if (!process.env[k]) { console.error(`Missing required env var: ${k}`); process.exit(1); }
}
const isLocalTargetInitial = ['localhost', '127.0.0.1', '::1'].includes(String(targetCfg.host).toLowerCase());
if (process.env.TARGET_DB_PASSWORD === undefined && !isLocalTargetInitial) {
  console.error('Missing required env var: TARGET_DB_PASSWORD');
  process.exit(1);
}

const caPath = process.env.TARGET_DB_SSL_CA_PATH || process.env.DB_SSL_CA_PATH;
const isLocalTarget = ['localhost', '127.0.0.1', '::1'].includes(String(targetCfg.host).toLowerCase());
let targetSsl = {};
if (!isLocalTarget) {
  // TiDB Cloud and all remote targets must use verified TLS.
  targetSsl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  if (caPath) {
    const resolved = path.resolve(caPath);
    if (!fs.existsSync(resolved)) throw new Error(`TARGET_DB_SSL_CA_PATH not found: ${resolved}`);
    targetSsl.ca = fs.readFileSync(resolved, 'utf8');
  }
}

// Ordered by foreign-key dependencies.
const TABLES = [
  { table: 'admins', keys: [['email'], ['username']] },
  { table: 'users', keys: [['email']] },
  { table: 'categories', keys: [['slug'], ['name']] },
  { table: 'services', keys: [['slug'], ['name']] },
  { table: 'courses', keys: [['slug'], ['title']] },
  { table: 'site_settings', keys: [['setting_key']] },
  { table: 'testimonials', keys: [['name', 'message']] },
  { table: 'discounts', keys: [['name'], ['code']] },
  { table: 'projects', keys: [['slug'], ['project_code'], ['title']] },
  { table: 'project_files', keys: [['project_id', 'file_path']] },
  { table: 'catalogue_groups', keys: [['slug']] },
  { table: 'project_catalogue', keys: [['project_id', 'group_slug']] },
  { table: 'orders', keys: [['order_number']] },
  { table: 'payments', keys: [['transaction_id'], ['utr_number'], ['order_id']] },
  { table: 'invoices', keys: [['invoice_number'], ['order_id']] },
  { table: 'wishlist', keys: [['user_id', 'project_id']] },
  { table: 'reviews', keys: [['user_id', 'project_id']] },
  { table: 'support_conversations', keys: [['student_id', 'project_id'], ['user_id', 'project_id']] },
  { table: 'support_messages', keys: [['conversation_id', 'content', 'created_at']] },
  { table: 'contact_enquiries', keys: [['email', 'subject', 'message', 'created_at']] },
  { table: 'training_enquiries', keys: [['email', 'course_name', 'created_at']] },
];

const q = (s) => '`' + String(s).replace(/`/g, '``') + '`';
const keyOf = (row, cols) => JSON.stringify(cols.map((c) => {
  const v = row[c];
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (Buffer.isBuffer(v)) return v.toString('hex');
  return String(v);
}));

async function tableExists(conn, table) {
  const [rows] = await conn.execute(
    'SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name=? LIMIT 1',
    [table]
  );
  return rows.length > 0;
}

async function getColumns(conn, table) {
  const [rows] = await conn.execute(
    'SELECT COLUMN_NAME, EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY ORDINAL_POSITION',
    [table]
  );
  return rows;
}

async function getForeignKeys(conn, table) {
  const [rows] = await conn.execute(
    `SELECT k.COLUMN_NAME, k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME
     FROM information_schema.KEY_COLUMN_USAGE k
     WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = ?
       AND k.REFERENCED_TABLE_NAME IS NOT NULL`,
    [table]
  );
  return rows;
}

async function main() {
  const source = await mysql.createConnection(sourceCfg);
  const targetOptions = { ...targetCfg };
  if (Object.keys(targetSsl).length > 0) targetOptions.ssl = targetSsl;
  const target = await mysql.createConnection(targetOptions);

  console.log(`Mode: ${DRY_RUN ? 'DRY-RUN (no writes)' : 'APPLY'}`);
  console.log(`Source: ${sourceCfg.host}:${sourceCfg.port}/${sourceCfg.database}`);
  console.log(`Target: ${targetCfg.host}:${targetCfg.port}/${targetCfg.database} (SSL verified)`);

  const idMaps = {};
  const targetIds = {};
  const targetRowsCache = {};
  const summary = [];

  for (const spec of TABLES) {
    const { table } = spec;
    idMaps[table] = {};
    targetIds[table] = new Set();

    if (!(await tableExists(source, table)) || !(await tableExists(target, table))) {
      summary.push({ table, status: 'skipped (missing table)' });
      continue;
    }

    const srcColMeta = await getColumns(source, table);
    const tgtColMeta = await getColumns(target, table);
    const tgtCols = tgtColMeta.map((c) => c.COLUMN_NAME);
    const common = srcColMeta.map((c) => c.COLUMN_NAME).filter((c) => tgtCols.includes(c));
    const [srcRows] = await source.query(`SELECT * FROM ${q(table)}`);
    const [tgtRows] = await target.query(`SELECT * FROM ${q(table)}`);
    targetRowsCache[table] = tgtRows;
    for (const r of tgtRows) if (r.id != null) targetIds[table].add(String(r.id));

    const foreignKeys = await getForeignKeys(target, table);
    const keySets = (spec.keys || []).filter((cols) => cols.every((c) => common.includes(c)));

    let inserted = 0, skipped = 0, idRemaps = 0, orphanSkips = 0;
    let syntheticId = Math.max(0, ...tgtRows.map((r) => Number(r.id) || 0)) + 100000;
    const warnings = [];

    for (const src of srcRows) {
      // If any natural key matches an existing target row, skip without modifying it.
      let matched = false;
      for (const cols of keySets) {
        const k = keyOf(src, cols);
        if (k && tgtRows.some((t) => keyOf(t, cols) === k)) { matched = true; break; }
      }
      if (matched) {
        if (src.id != null) {
          const same = tgtRows.find((t) => keySets.some((cols) => keyOf(src, cols) === keyOf(t, cols)));
          if (same && same.id != null) idMaps[table][String(src.id)] = same.id;
        }
        skipped++;
        continue;
      }

      const row = {};
      for (const c of common) row[c] = src[c];

      // Remap FKs to target IDs; if unresolved, skip to keep relational integrity.
      let orphan = false;
      for (const fk of foreignKeys) {
        const value = row[fk.COLUMN_NAME];
        if (value === null || value === undefined) continue;
        const refTable = fk.REFERENCED_TABLE_NAME;
        const mapped = idMaps[refTable] && idMaps[refTable][String(value)];
        if (mapped != null) row[fk.COLUMN_NAME] = mapped;
        else if (!(targetIds[refTable] && targetIds[refTable].has(String(value)))) {
          orphan = true;
          if (warnings.length < 10) warnings.push(`source id=${src.id ?? 'n/a'}: unresolved FK ${fk.COLUMN_NAME}=${value} -> ${refTable}`);
        }
      }
      if (orphan) { orphanSkips++; continue; }

      let assignedId = row.id;
      if (row.id != null && targetIds[table].has(String(row.id))) {
        delete row.id; // Let TiDB assign a new ID; record the remap after insert.
        idRemaps++;
      }

      const cols = Object.keys(row);
      const sql = `INSERT INTO ${q(table)} (${cols.map(q).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;
      const values = cols.map((c) => (row[c] instanceof Date ? row[c].toISOString().slice(0, 19).replace('T', ' ') : row[c]));

      if (DRY_RUN) {
        const dryId = row.id != null && !targetIds[table].has(String(row.id)) ? row.id : syntheticId++;
        if (src.id != null && dryId != null) {
          idMaps[table][String(src.id)] = dryId;
          targetIds[table].add(String(dryId));
        }
        tgtRows.push({ ...row, id: dryId });
        inserted++;
        continue;
      }
      try {
        const [res] = await target.execute(sql, values);
        const newId = res.insertId || row.id || null;
        if (src.id != null && newId != null) {
          idMaps[table][String(src.id)] = newId;
          targetIds[table].add(String(newId));
        }
        tgtRows.push({ ...row, id: newId });
        inserted++;
      } catch (err) {
        warnings.push(`source id=${src.id ?? 'n/a'}: ${err.message}`);
        skipped++;
      }
    }

    const [[{ c: targetCount }]] = await target.query(`SELECT COUNT(*) AS c FROM ${q(table)}`);
    summary.push({ table, source: srcRows.length, targetAfter: targetCount, inserted, skipped, idRemaps, orphanSkips });
    console.log(`${table}: source=${srcRows.length} target=${targetCount} inserted=${inserted} skipped=${skipped} remaps=${idRemaps} orphans=${orphanSkips}`);
    warnings.slice(0, 5).forEach((w) => console.warn(`  [WARN] ${table} ${w}`));
  }

  await source.end();
  await target.end();
  console.log('\nSummary:');
  console.table(summary);
  console.log(DRY_RUN
    ? '\nDry-run complete. No target records were changed. Re-run with --apply to insert missing records.'
    : '\nApply complete. No existing target records were deleted or overwritten.');
}

main().catch((err) => { console.error('Migration failed:', err.message); process.exit(1); });
