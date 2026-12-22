const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = Number(process.env.DB_PORT || 3306);
const dbName = process.env.DB_NAME || 'final_year_ecommerce';
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD || '';

const poolConfig = {
  host: dbHost,
  user: dbUser,
  password: dbPassword,
  database: dbName,
  port: dbPort,
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
};

// TiDB Cloud requires a verified TLS connection. Load the CA certificate from
// DB_SSL_CA_PATH when provided. SSL certificate verification is never disabled.
const caPath = process.env.DB_SSL_CA_PATH
  ? path.resolve(process.env.DB_SSL_CA_PATH)
  : '';

if (caPath) {
  if (!fs.existsSync(caPath)) {
    throw new Error(`DB_SSL_CA_PATH is set but the CA certificate file was not found: ${caPath}`);
  }
  poolConfig.ssl = {
    ca: fs.readFileSync(caPath, 'utf8'),
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
  };
} else if (dbHost && !['localhost', '127.0.0.1', '::1'].includes(dbHost)) {
  // Non-local hosts (TiDB Cloud) must use TLS. Provide DB_SSL_CA_PATH when the
  // platform does not trust the server CA by default.
  poolConfig.ssl = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
  };
}

const pool = mysql.createPool(poolConfig);

const testConnection = async () => {
  const connection = await pool.getConnection();
  await connection.ping();
  connection.release();
  return { database: dbName, host: dbHost, port: dbPort, ssl: Boolean(poolConfig.ssl) };
};

// Startup connectivity check (non-fatal log; /api/health reports real status).
(async () => {
  try {
    const info = await testConnection();
    console.log(`Database connected successfully (db=${info.database}, host=${info.host}, ssl=${info.ssl})`);
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
})();

module.exports = pool;
module.exports.testConnection = testConnection;
module.exports.dbConfig = { dbName, dbHost, dbPort };
