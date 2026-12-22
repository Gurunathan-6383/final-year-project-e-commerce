/**
 * Create a complete logical backup of the local MySQL database (schema + data)
 * without requiring mysqldump on PATH.
 *
 * Usage:
 *   node backend/scripts/backup-local-db.js
 *   node backend/scripts/backup-local-db.js --output C:\path\backup.sql
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const outputArgIndex = process.argv.indexOf('--output');
const defaultName = `local-backup-${process.env.SOURCE_DB_NAME || process.env.DB_NAME || 'database'}-${new Date().toISOString().replace(/[:.]/g, '-')}.sql`;
const outputPath = outputArgIndex >= 0 && process.argv[outputArgIndex + 1]
  ? path.resolve(process.argv[outputArgIndex + 1])
  : path.resolve(__dirname, '../backups', defaultName);

const cfg = {
  host: process.env.SOURCE_DB_HOST || process.env.DB_HOST || 'localhost',
  port: Number(process.env.SOURCE_DB_PORT || process.env.DB_PORT || 3306),
  user: process.env.SOURCE_DB_USER || process.env.DB_USER || 'root',
  password: process.env.SOURCE_DB_PASSWORD ?? process.env.DB_PASSWORD ?? '',
  database: process.env.SOURCE_DB_NAME || process.env.DB_NAME || 's3_technologies',
};

const esc = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (Buffer.isBuffer(v)) return `0x${v.toString('hex')}`;
  if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\0/g, '\\0')}'`;
};

const q = (s) => '`' + String(s).replace(/`/g, '``') + '`';

async function main() {
  const conn = await mysql.createConnection(cfg);
  const lines = [
    `-- Local backup created ${new Date().toISOString()}`,
    `-- Source database: ${cfg.database} on ${cfg.host}:${cfg.port}`,
    '-- Restore only to a database you own; do not overwrite live production records.',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS=0;',
    '',
  ];

  const [tables] = await conn.query('SHOW TABLES');
  const counts = {};
  for (const row of tables) {
    const table = Object.values(row)[0];
    const [create] = await conn.query(`SHOW CREATE TABLE ${q(table)}`);
    const ddl = Object.values(create[0])[1];
    lines.push(`DROP TABLE IF EXISTS ${q(table)};`);
    lines.push(`${ddl};`);

    const [cols] = await conn.query(
      'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? ORDER BY ORDINAL_POSITION',
      [cfg.database, table]
    );
    const names = cols.map((c) => c.COLUMN_NAME);
    const [rows] = await conn.query(`SELECT * FROM ${q(table)}`);
    counts[table] = rows.length;
    if (rows.length > 0) {
      const colList = names.map(q).join(', ');
      const values = rows.map((r) => `  (${names.map((n) => esc(r[n])).join(', ')})`).join(',\n');
      lines.push(`INSERT INTO ${q(table)} (${colList}) VALUES\n${values};`);
    }
    lines.push('');
  }

  lines.push('SET FOREIGN_KEY_CHECKS=1;');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
  await conn.end();
  console.log(`Backup written: ${outputPath}`);
  console.log(`Tables: ${tables.length} | Total rows: ${Object.values(counts).reduce((a, b) => a + b, 0)}`);
}

main().catch((err) => {
  console.error('Backup failed:', err.message);
  process.exit(1);
});
