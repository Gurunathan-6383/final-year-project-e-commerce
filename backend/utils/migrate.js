const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { CATEGORY_DOMAIN, PROJECT_DOMAIN_ASSIGNMENTS } = require('./domains');
const { syncAllProjectRatings } = require('./reviewRating');
const { seedInvoiceSettings } = require('./invoiceSettings');
const { seedAnnouncementSettings } = require('./announcementSettings');
const { backfillVerifiedOrders } = require('./invoiceGenerator');
const { seedBlockchainProjects } = require('./seedBlockchainProjects');
const { seedCatalogueGroups, syncProjectTaxonomy } = require('./catalogue');

/**
 * Small, idempotent schema upgrades for existing installations.
 * The original seeded database predates project card images and domain
 * assignments, so we add the columns only when they are missing and never
 * recreate or overwrite any table or project data.
 */
const SAFE_IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

const ensureColumn = async (table, column, definition) => {
  if (!SAFE_IDENTIFIER.test(table) || !SAFE_IDENTIFIER.test(column)) {
    throw new Error(`Unsafe migration identifier: ${table}.${column}`);
  }

  const [columns] = await pool.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (columns.length > 0) return false;

  await pool.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
};

const ensureIndex = async (table, index, column) => {
  if (!SAFE_IDENTIFIER.test(table) || !SAFE_IDENTIFIER.test(index) || !SAFE_IDENTIFIER.test(column)) {
    throw new Error(`Unsafe migration identifier: ${table}.${index}.${column}`);
  }

  const [indexes] = await pool.execute(
    `SELECT INDEX_NAME FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [table, index]
  );
  if (indexes.length > 0) return false;

  await pool.execute(`CREATE INDEX ${index} ON ${table} (${column})`);
  return true;
};

/**
 * Create a table only when it is missing. Existing tables (and all of their
 * data) are never altered or recreated by the wishlist migration.
 */
const ensureTable = async (table, definition) => {
  if (!SAFE_IDENTIFIER.test(table)) {
    throw new Error(`Unsafe migration identifier: ${table}`);
  }

  const [tables] = await pool.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  if (tables.length > 0) return false;

  await pool.execute(`CREATE TABLE ${table} (${definition}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  return true;
};

/**
 * Per-student saved projects. The UNIQUE (user_id, project_id) key makes every
 * add idempotent at the database level, so double-clicks or repeated requests
 * can never create duplicate wishlist entries.
 */
const createWishlistTable = async () => ensureTable('wishlist', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  project_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  UNIQUE KEY uniq_wishlist_user_project (user_id, project_id),
  INDEX idx_wishlist_user (user_id)
`);

/**
 * Student reviews. The UNIQUE (user_id, project_id) key enforces the
 * "one review per purchased project per student" rule at the database level.
 * Status always starts as pending and is only changed by an authenticated
 * admin through the review management API.
 */
const createReviewsTable = async () => ensureTable('reviews', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  project_id INT NOT NULL,
  rating TINYINT NOT NULL,
  feedback TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  admin_note TEXT DEFAULT NULL,
  reviewed_by INT DEFAULT NULL,
  reviewed_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES admins (id) ON DELETE SET NULL,
  UNIQUE KEY uniq_review_user_project (user_id, project_id),
  INDEX idx_reviews_status (status),
  INDEX idx_reviews_project_status (project_id, status)
`);

/**
 * One immutable invoice per verified order. All monetary values and the
 * billing/project/company details are copied into snapshots at generation
 * time so later edits to users, projects or settings cannot rewrite history.
 * The UNIQUE keys guarantee no duplicate invoice or invoice number.
 */
const createInvoicesTable = async () => ensureTable('invoices', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(50) NOT NULL,
  order_id INT NOT NULL,
  user_id INT NOT NULL,
  project_id INT NOT NULL,
  order_number VARCHAR(50) DEFAULT NULL,
  order_date DATETIME DEFAULT NULL,
  invoice_date DATETIME NOT NULL,
  payment_verified_at DATETIME DEFAULT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID',
  payment_method VARCHAR(100) DEFAULT NULL,
  transaction_id VARCHAR(100) DEFAULT NULL,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax_name VARCHAR(50) DEFAULT NULL,
  tax_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  billing_snapshot LONGTEXT NOT NULL,
  project_snapshot LONGTEXT NOT NULL,
  company_snapshot LONGTEXT NOT NULL,
  pdf_path VARCHAR(500) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  UNIQUE KEY uniq_invoice_order (order_id),
  UNIQUE KEY uniq_invoice_number (invoice_number),
  INDEX idx_invoices_user (user_id),
  INDEX idx_invoices_date (invoice_date)
`);

/**
 * Admin-managed discount campaigns. Selections are stored as JSON arrays so a
 * campaign can target all projects, explicit projects, categories/domains, or
 * any combination of them without duplicating project rows.
 */
const createDiscountsTable = async () => ensureTable('discounts', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT DEFAULT NULL,
  type ENUM('percentage', 'fixed') NOT NULL DEFAULT 'percentage',
  value DECIMAL(10,2) NOT NULL,
  scope ENUM('all', 'projects', 'categories', 'combined') NOT NULL DEFAULT 'all',
  project_ids LONGTEXT NOT NULL DEFAULT '[]',
  category_ids LONGTEXT NOT NULL DEFAULT '[]',
  domain_slugs LONGTEXT NOT NULL DEFAULT '[]',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  priority INT NOT NULL DEFAULT 0,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES admins (id) ON DELETE SET NULL,
  INDEX idx_discounts_status (status),
  INDEX idx_discounts_dates (start_date, end_date)
`);

/**
 * Immutable per-order discount snapshot. `orders.amount` and
 * `payments.amount` remain the final payable amount so all existing revenue,
 * verification and invoice logic stays unchanged. These columns only explain
 * how that final amount was reached and must never be recalculated later.
 */
const ensureOrderDiscountColumns = async () => {
  await ensureColumn('orders', 'original_amount', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
  await ensureColumn('orders', 'discount_amount', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
  await ensureColumn('orders', 'discount_id', 'INT DEFAULT NULL');
  await ensureColumn('orders', 'discount_name', 'VARCHAR(150) DEFAULT NULL');
  await ensureColumn('orders', 'discount_type', 'VARCHAR(20) DEFAULT NULL');
  await ensureColumn('orders', 'discount_value', 'DECIMAL(10,2) DEFAULT NULL');
  await ensureColumn('orders', 'discount_percent', 'DECIMAL(6,2) DEFAULT NULL');
};

/**
 * One support conversation per purchased project per student. `order_id` records
 * the verified purchase that unlocked the conversation; ownership of that order
 * is re-checked by the API before any message is accepted. The UNIQUE key makes
 * concurrent "open chat" requests safe and guarantees the chat history stays
 * isolated between students and between projects.
 */
const createSupportConversationsTable = async () => ensureTable('support_conversations', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  project_id INT NOT NULL,
  order_id INT NOT NULL,
  status ENUM('active', 'resolved') NOT NULL DEFAULT 'active',
  last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  UNIQUE KEY uniq_support_student_project (student_id, project_id),
  INDEX idx_support_status (status),
  INDEX idx_support_last_message (last_message_at)
`);

/**
 * Complete, append-only message history. `sender_role` decides which side the
 * bubble belongs to, and `is_read` tracks whether the *recipient* has seen it.
 * Attachment columns hold only a relative path inside uploads/support — the
 * browser must call an authenticated endpoint, never a public static URL.
 */
const createSupportMessagesTable = async () => ensureTable('support_messages', `
  id INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  sender_id INT DEFAULT NULL,
  sender_role ENUM('student', 'admin', 'system') NOT NULL,
  message_type ENUM('text', 'image', 'file') NOT NULL DEFAULT 'text',
  content TEXT DEFAULT NULL,
  attachment_name VARCHAR(255) DEFAULT NULL,
  attachment_path VARCHAR(500) DEFAULT NULL,
  attachment_mime VARCHAR(150) DEFAULT NULL,
  attachment_size INT DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES support_conversations (id) ON DELETE CASCADE,
  INDEX idx_support_messages_conversation (conversation_id, id),
  INDEX idx_support_messages_unread (conversation_id, is_read)
`);

/**
 * Backfill only projects that do not have an assigned domain. Explicit
 * assignments win; everything else falls back to its single category domain.
 * Already assigned projects are never touched.
 */
const backfillDomainAssignments = async () => {
  const [projects] = await pool.execute(
    `SELECT p.id, p.project_code, c.slug AS category_slug
     FROM projects p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.domain_slug IS NULL OR p.domain_slug = ''`
  );

  for (const project of projects) {
    const domain = PROJECT_DOMAIN_ASSIGNMENTS[String(project.project_code || '').toUpperCase()]
      || CATEGORY_DOMAIN[project.category_slug];
    if (domain) {
      await pool.execute('UPDATE projects SET domain_slug = ? WHERE id = ?', [domain, project.id]);
    }
  }
};

/**
 * Idempotently seed the NS3 Projects category. NS2 Projects has always been a
 * seeded category; NS3 follows the same structure and is inserted only when it
 * does not already exist, so existing categories and projects are never touched.
 */
const seedNs3Category = async () => {
  const [existing] = await pool.execute(
    'SELECT id FROM categories WHERE name = ? OR slug = ? LIMIT 1',
    ['NS3 Projects', 'ns3-projects']
  );
  if (existing.length > 0) return false;

  await pool.execute(`
    INSERT INTO categories (id, name, slug, description, icon, display_order, is_active)
    VALUES (15, ?, ?, ?, ?, ?, 1)
  `, [
    'NS3 Projects',
    'ns3-projects',
    'Network simulations using NS3 discrete-event simulator for 5G, IoT, vehicular and next-generation communication protocols.',
    'Network',
    15
  ]);
  return true;
};

/**
 * Idempotently seed the single NS3 showcase project. It is inserted only when
 * neither its code nor its slug already exists, so re-running migrations never
 * creates a duplicate and never changes any other project record.
 */
const seedNs301Project = async () => {
  const [existing] = await pool.execute(
    'SELECT id FROM projects WHERE project_code = ? OR slug = ? LIMIT 1',
    ['NS301', 'performance-analysis-of-network-traffic-using-ns3-simulator-ns301']
  );
  if (existing.length > 0) return false;

  await pool.execute(`
    INSERT INTO projects (
      project_code, title, slug, category_id, domain_slug, technology, ieee_year,
      price, original_price, short_description, abstract, introduction,
      problem_statement, existing_system, proposed_system, modules,
      key_features, software_requirements, hardware_requirements,
      demo_video_url, base_paper_url, is_featured, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `, [
    'NS301',
    'Performance Analysis of Network Traffic Using NS3 Simulator',
    'performance-analysis-of-network-traffic-using-ns3-simulator-ns301',
    15,
    'networking',
    'NS3 / C++ / Python / Linux',
    2024,
    2199.00,
    3499.00,
    'A network simulation project that analyzes network traffic, packet delivery ratio, throughput, latency, and packet loss using the NS3 network simulator.',
    'Evaluating the behaviour of a computer network under realistic traffic loads is essential before any physical deployment, yet building a laboratory testbed is expensive, difficult to reproduce and hard to scale. This project presents a complete discrete-event simulation and analysis framework built on the NS3 network simulator. Parameterised network topologies are described in C++, traffic sources generate constant-bit-rate and bursty UDP/TCP flows, and NS3 trace sinks capture per-packet events during each run. A Python analysis pipeline then processes the trace files to compute the key quality-of-service metrics: packet delivery ratio, aggregate and per-flow throughput, average and percentile end-to-end latency, jitter, and packet loss. Multiple scenarios varying node density, link bandwidth, queue size and routing protocol are executed and compared, with matplotlib graphs and a consolidated report generated automatically. The framework is reproducible, modular and extendable, making it suitable for academic research and final-year engineering projects in computer networking.',
    'Network traffic analysis measures how data flows through a network and quantifies the quality of service delivered to applications. Metrics such as packet delivery ratio, throughput, latency and packet loss determine whether a protocol or topology is fit for purpose. The NS3 discrete-event simulator allows these characteristics to be studied safely and repeatedly in software. This project builds such a simulation environment and pairs it with an automated analytics pipeline, so that different network designs can be compared using measured evidence rather than assumption.',
    'Physical network testbeds require costly hardware, occupy significant space and cannot easily reproduce identical conditions across experiments. Proprietary or closed simulators limit visibility into protocol internals and offer little control over low-level parameters. Manual analysis of raw trace files is slow and error-prone, and small changes in topology or traffic often invalidate earlier results. There is a need for an open, scriptable and repeatable simulation framework that generates traffic, captures packet-level events and automatically derives standard performance metrics for comparison.',
    'Traditionally, network performance is assessed either on physical laboratory equipment or with basic packet tools such as ping and iperf. Physical setups are constrained by fixed device counts and are expensive to scale, while simple tools provide only coarse measurements and cannot model routing behaviour or congestion under controlled failure conditions. Existing simulator scripts are frequently hard-coded to a single scenario and produce raw logs without a structured analysis step.',
    'The proposed system is a two-stage pipeline. In the simulation stage, C++ scenario scripts built on the NS3 API define nodes, channels, MAC and IP layers, routing protocols and application traffic patterns; trace helpers emit detailed per-packet logs in NS3 trace and PCAP formats. In the analysis stage, Python scripts parse these traces and compute packet delivery ratio, throughput, end-to-end delay, jitter and packet loss, aggregating results across repeated runs with configurable seeds. A scenario runner varies parameters such as node count, data rate and queue size, and a reporting module produces comparative tables and graphs. Objectives include: (1) model realistic network topologies in NS3, (2) generate controlled traffic and capture packet-level traces, (3) compute and visualise core QoS metrics, and (4) compare protocol and topology configurations objectively.',
    JSON.stringify([
      'Network Topology & Node Configuration Module',
      'Traffic Generator & Application Layer (CBR / UDP / TCP)',
      'Routing & MAC Protocol Configuration Module',
      'Trace Capture & PCAP Logging Subsystem',
      'Performance Metrics Computation Engine (PDR, Throughput, Delay, Loss)',
      'Python Statistical Analysis & Graph Plotting',
      'Scenario Runner, Comparison & Report Generation'
    ]),
    JSON.stringify([
      'Packet Delivery Ratio (PDR) measurement across scenarios',
      'Aggregate and per-flow throughput / goodput analysis',
      'End-to-end delay and jitter profiling',
      'Packet loss quantification with queue-drop tracking',
      'Multiple topologies including LAN, MANET and mesh',
      'C++ NS3 scenario scripts with Python trace analytics',
      'Parameterised, repeatable runs with configurable random seeds',
      'Automated comparative graphs and consolidated reports'
    ]),
    'Operating System: Ubuntu 20.04 / 22.04 LTS Linux (WSL2 supported on Windows); Simulator: NS-3.35 or NS-3.36; Languages: C++ (scenario and protocol scripts), Python 3.8+ (analysis with pandas, NumPy, matplotlib); Tools: CMake / waf build system, Gnuplot, Wireshark, Visual Studio Code, Git',
    'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB minimum (16 GB recommended for large topologies); Storage: 20 GB free disk space; Network: local machine or WSL2 environment for running NS3 simulations',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    '/uploads/papers/IEEE_2024_NS301_Network_Traffic_Analysis.pdf'
  ]);
  return true;
};

/**
 * Additive public-site taxonomy. These tables are new and never replace or
 * alter any existing project, user, order, payment, invoice or enquiry record.
 */
const createCatalogueTables = async () => {
  await ensureTable('catalogue_groups', `
    id INT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(32) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    degree_slug VARCHAR(120) DEFAULT NULL,
    parent_slug VARCHAR(120) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    icon VARCHAR(100) DEFAULT 'Layers',
    matchers LONGTEXT DEFAULT NULL,
    is_fallback TINYINT(1) NOT NULL DEFAULT 0,
    display_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_catalogue_type (type, is_active),
    INDEX idx_catalogue_parent (parent_slug)
  `);

  await ensureTable('project_catalogue', `
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    group_slug VARCHAR(120) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    UNIQUE KEY uniq_project_catalogue (project_id, group_slug),
    INDEX idx_project_catalogue_group (group_slug)
  `);
};

/**
 * One-time correction of the public contact block. Existing installations had
 * stale demo contact values; this runs only once and never rewrites an admin
 * change made after the migration has completed.
 */
const seedExactContactSettings = async () => {
  const [flag] = await pool.execute(
    "SELECT id FROM site_settings WHERE setting_key = 'contact_details_migration_v2' LIMIT 1"
  );
  if (flag.length > 0) return;

  const values = [
    ['company_name', 'S3 Technologies', 'company', 'Official company name shown on the website'],
    ['contact_phone', '97893 - 39435', 'contact', 'Primary mobile number'],
    ['contact_phone_2', '96298 - 68306', 'contact', 'Secondary mobile number'],
    ['contact_phone_alt', '96298 - 68306', 'contact', 'Alternative mobile number'],
    ['landline_phone', '0452 - 4373398', 'contact', 'Office landline number'],
    ['whatsapp_number', '919789339435', 'contact', 'WhatsApp direct chat number'],
    ['office_address', '#43, First Floor, North Masi Street, (Opp to Krishnan Kovil), Subburaja Lorry Services Upstairs, Simmakkal, Madurai - 625 001.', 'contact', 'Office address shown on the website'],
    ['google_map_embed', 'https://www.google.com/maps?q=%2343%2C%20First%20Floor%2C%20North%20Masi%20Street%2C%20Simmakkal%2C%20Madurai%20-%20625%20001&output=embed', 'contact', 'Google Maps location for the Madurai office'],
  ];

  for (const [key, value, group, description] of values) {
    await pool.execute(`
      INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), setting_group = VALUES(setting_group), description = VALUES(description)
    `, [key, value, group, description]);
  }

  await pool.execute(`
    INSERT IGNORE INTO site_settings (setting_key, setting_value, setting_group, description)
    VALUES ('contact_details_migration_v2', '1', 'system', 'Marks the exact-contact migration as complete')
  `);
};

const bootstrapBaseSchema = async () => {
  // Fresh-database bootstrap only. If the core users table already exists, we
  // never replay the seed SQL (it contains INSERTs) to avoid duplicates.
  const [usersTable] = await pool.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'`
  );
  if (usersTable.length > 0) return { bootstrapped: false };

  const candidates = [
    path.resolve(__dirname, '../../database/database_tidb.sql'),
    path.resolve(__dirname, '../../database/database.sql'),
  ];
  const schemaPath = candidates.find((p) => fs.existsSync(p));
  if (!schemaPath) {
    console.warn('Base schema SQL file not found; skipping bootstrap.');
    return { bootstrapped: false, reason: 'schema_not_found' };
  }

  let sql = fs.readFileSync(schemaPath, 'utf8');
  sql = sql.replace(/^\uFEFF/, '');

  // Skip DB creation/selection and transaction wrappers; deployment DB is selected by DB_NAME.
  const blocks = sql
    .split(/;\s*[\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => !/^CREATE\s+DATABASE/i.test(s))
    .filter((s) => !/^USE\s+/i.test(s))
    .filter((s) => !/^SET\s+/i.test(s))
    .filter((s) => !/^START\s+TRANSACTION/i.test(s))
    .filter((s) => !/^COMMIT/i.test(s))
    .filter((s) => !/^ROLLBACK/i.test(s));

  for (const stmt of blocks) {
    const statement = stmt.endsWith(';') ? stmt : `${stmt};`;
    const safeStmt = statement.replace(/CREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS)/i, 'CREATE TABLE IF NOT EXISTS ');
    await pool.query(safeStmt);
  }

  console.log(`Bootstrapped base schema from ${path.basename(schemaPath)} (${blocks.length} statements).`);
  return { bootstrapped: true, statements: blocks.length };
};

const runMigrations = async () => {
  await bootstrapBaseSchema();
  await ensureColumn('projects', 'image_url', 'VARCHAR(255) DEFAULT NULL AFTER base_paper_url');
  await ensureColumn('projects', 'domain_slug', 'VARCHAR(64) DEFAULT NULL AFTER category_id');
  await ensureIndex('projects', 'idx_projects_domain', 'domain_slug');
  await seedNs3Category();
  await seedNs301Project();
  await backfillDomainAssignments();
  await seedBlockchainProjects();
  await createWishlistTable();
  await createReviewsTable();
  await createDiscountsTable();
  await ensureOrderDiscountColumns();
  await createInvoicesTable();
  await createSupportConversationsTable();
  await createSupportMessagesTable();
  await seedInvoiceSettings();
  await seedAnnouncementSettings();
  await seedExactContactSettings();
  await createCatalogueTables();
  await seedCatalogueGroups(pool);
  await syncProjectTaxonomy(pool);

  // Older installations already have verified orders; give each one the
  // invoice it should have received at verification time (never duplicates).
  await backfillVerifiedOrders();

  // Cached public rating summary on each project. Existing installations get
  // the columns added and then recalculated from approved reviews only.
  await ensureColumn('projects', 'rating', 'DECIMAL(3,1) DEFAULT NULL AFTER downloads_count');
  await ensureColumn('projects', 'reviews_count', 'INT DEFAULT 0 AFTER rating');
  await syncAllProjectRatings(pool);
};

module.exports = { runMigrations };
