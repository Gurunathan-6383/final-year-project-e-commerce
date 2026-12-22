const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { normalizeDomain, domainForProject } = require('../utils/domains');
const { ensureInvoiceForOrder } = require('../utils/invoiceGenerator');

const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');

const getUploadedFile = (files, field) => {
  if (!files) return null;
  if (Array.isArray(files[field])) return files[field][0] || null;
  return files[field] || null;
};

const uploadedFileUrl = (file) => {
  if (!file) return null;
  const relative = path.relative(UPLOAD_ROOT, file.path).replace(/\\/g, '/');
  return `/uploads/${relative}`;
};

const fileUrlFromStoredPath = (storedPath) => {
  if (!storedPath) return null;
  const value = String(storedPath);
  return value.startsWith('/uploads/') ? value : `/uploads/${value.replace(/^\/+/, '')}`;
};

const deleteStoredFile = (url) => {
  if (!url || !String(url).startsWith('/uploads/')) return;
  const relative = String(url).replace(/^\/uploads\//, '').replace(/\\/g, '/');
  const target = path.resolve(UPLOAD_ROOT, relative);
  const root = `${path.resolve(UPLOAD_ROOT)}${path.sep}`;
  if (!target.startsWith(root) || !fs.existsSync(target)) return;
  try {
    fs.unlinkSync(target);
  } catch (error) {
    console.error('Unable to remove old upload:', error.message);
  }
};

const slugify = (value = '', code = '') =>
  `${String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}-${String(code).toLowerCase()}`;

const toBool = (value, fallback = 0) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase()) ? 1 : 0;
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeList = (value) => {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) return JSON.stringify(value.filter(Boolean).map(String));
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '[]';
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return JSON.stringify(parsed.filter(Boolean).map(String));
    } catch {
      // Treat plain textarea input as one item per line or semicolon.
    }
    return JSON.stringify(trimmed.split(/\r?\n|;/).map((item) => item.trim()).filter(Boolean));
  }
  return JSON.stringify([String(value)]);
};

const cleanText = (value, fallback = '') =>
  value === undefined || value === null ? fallback : String(value).trim();

const cleanLongText = (value, fallback = '') =>
  value === undefined || value === null ? fallback : String(value);

const cleanUrl = (value) => {
  const url = cleanText(value);
  if (!url) return null;
  return url;
};

const cleanVideoUrl = (value) => {
  const url = cleanText(value);
  if (!url) return null;
  if (!/^(https?:\/\/|\/uploads\/)/i.test(url)) return false;
  return url;
};

const parseJsonArray = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => Number.isInteger(Number(item))) : [];
  } catch {
    return [];
  }
};

const generateAdminToken = (id) => {
  return jwt.sign({ id, role: 'admin' }, process.env.JWT_SECRET || 's3_super_secret_jwt_key_2024_secure_key', {
    expiresIn: '7d'
  });
};

// @desc    Admin Login
// @route   POST /api/admin/login
// @access  Public
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Admin email and password are required.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, name, email, password, role, is_active FROM admins WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });
    }

    const admin = rows[0];

    if (!admin.is_active) {
      return res.status(403).json({ success: false, message: 'Admin account has been deactivated.' });
    }

    // Password is verified only against the stored bcrypt hash.
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Update last login
    await pool.execute('UPDATE admins SET last_login = NOW() WHERE id = ?', [admin.id]);

    const token = generateAdminToken(admin.id);

    return res.json({
      success: true,
      message: 'Admin authentication successful.',
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Admin Login Error:', error);
    return res.status(500).json({ success: false, message: 'Server error during admin login.' });
  }
};

// @desc    Get Admin Dashboard Overview Statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    // 1. Total Students
    const [studentCount] = await pool.execute('SELECT COUNT(*) as total FROM users');
    
    // 2. Total Projects
    const [projectCount] = await pool.execute('SELECT COUNT(*) as total FROM projects');
    
    // 3. Project visibility / featured breakdown
    const [projectBreakdown] = await pool.execute(`
      SELECT 
        SUM(is_active = 1) as active_projects,
        SUM(is_active = 0) as inactive_projects,
        SUM(is_featured = 1) as featured_projects
      FROM projects
    `);

    // 4. Category count
    const [categoryCount] = await pool.execute('SELECT COUNT(*) as total FROM categories');

    // 5. Order status breakdown
    const [orderBreakdown] = await pool.execute(`
      SELECT 
        SUM(status = 'pending') as pending_orders,
        SUM(status = 'verified') as verified_orders,
        SUM(status = 'rejected') as rejected_orders
      FROM orders
    `);

    // 6. Total Orders
    const [orderCount] = await pool.execute('SELECT COUNT(*) as total FROM orders');
    
    // 7. Pending Payments
    const [pendingCount] = await pool.execute("SELECT COUNT(*) as total FROM payments WHERE payment_status = 'pending'");
    
    // 5. Verified Payments
    const [verifiedCount] = await pool.execute("SELECT COUNT(*) as total FROM payments WHERE payment_status = 'verified'");
    
    // 6. Total Revenue from verified payments
    const [revenueCount] = await pool.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE payment_status = 'verified'");

    // 7. Recent Orders (Last 5)
    const [recentOrders] = await pool.execute(`
      SELECT 
        o.id, o.order_number, o.amount, o.discount_amount, o.discount_name, o.status, o.created_at,
        u.name as student_name, u.email as student_email,
        p.project_code, p.title as project_title,
        pay.transaction_id, pay.payment_status, pay.payment_method
      FROM orders o
      JOIN users u ON o.user_id = u.id
      JOIN projects p ON o.project_id = p.id
      LEFT JOIN payments pay ON o.id = pay.order_id
      ORDER BY o.id DESC
      LIMIT 6
    `);

    // 8. Recent Enquiries (Last 5)
    const [recentEnquiries] = await pool.execute(
      'SELECT id, name, email, phone, course_name, status, created_at FROM training_enquiries ORDER BY id DESC LIMIT 5'
    );

    // 9. Student review moderation breakdown
    const [reviewBreakdown] = await pool.execute(`
      SELECT
        COUNT(*) AS total_reviews,
        SUM(status = 'pending') AS pending_reviews,
        SUM(status = 'approved') AS approved_reviews,
        SUM(status = 'rejected') AS rejected_reviews
      FROM reviews
    `);

    return res.json({
      success: true,
      stats: {
        totalStudents: studentCount[0].total,
        totalProjects: projectCount[0].total,
        activeProjects: Number(projectBreakdown[0].active_projects || 0),
        inactiveProjects: Number(projectBreakdown[0].inactive_projects || 0),
        featuredProjects: Number(projectBreakdown[0].featured_projects || 0),
        totalCategories: categoryCount[0].total,
        totalOrders: orderCount[0].total,
        pendingOrders: Number(orderBreakdown[0].pending_orders || 0),
        verifiedOrders: Number(orderBreakdown[0].verified_orders || 0),
        rejectedOrders: Number(orderBreakdown[0].rejected_orders || 0),
        pendingPayments: pendingCount[0].total,
        verifiedPayments: verifiedCount[0].total,
        totalRevenue: parseFloat(revenueCount[0].total || 0),
        totalReviews: Number(reviewBreakdown[0].total_reviews || 0),
        pendingReviews: Number(reviewBreakdown[0].pending_reviews || 0),
        approvedReviews: Number(reviewBreakdown[0].approved_reviews || 0),
        rejectedReviews: Number(reviewBreakdown[0].rejected_reviews || 0),
        recentOrders,
        recentEnquiries
      }
    });
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving dashboard statistics.' });
  }
};

// ===================================================================
// ADMIN PROJECT MANAGEMENT
// ===================================================================

// @desc    Get All Projects for Admin Table
// @route   GET /api/admin/projects
// @access  Private (Admin)
exports.getAdminProjects = async (req, res) => {
  try {
    const [projects] = await pool.execute(`
      SELECT 
        p.*,
        c.name as category_name,
        (SELECT COUNT(*) FROM project_files f WHERE f.project_id = p.id AND f.file_type = 'screenshot') as screenshot_count
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.id DESC
    `);

    return res.json({ success: true, projects });
  } catch (error) {
    console.error('GetAdminProjects Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving projects.' });
  }
};

// @desc    Get One Complete Project Record for Editing
// @route   GET /api/admin/projects/:id
// @access  Private (Admin)
exports.getAdminProject = async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = rows[0];
    try {
      project.modules = project.modules ? JSON.parse(project.modules) : [];
    } catch {
      project.modules = project.modules ? [project.modules] : [];
    }
    try {
      project.key_features = project.key_features ? JSON.parse(project.key_features) : [];
    } catch {
      project.key_features = project.key_features ? [project.key_features] : [];
    }

    const [files] = await pool.execute(
      'SELECT id, file_name, file_type, file_path, file_size, is_public FROM project_files WHERE project_id = ? ORDER BY id DESC',
      [project.id]
    );
    project.files = files.map((file) => ({ ...file, url: fileUrlFromStoredPath(file.file_path) }));

    return res.json({ success: true, project });
  } catch (error) {
    console.error('GetAdminProject Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving project.' });
  }
};

// @desc    Create a New Project
// @route   POST /api/admin/projects
// @access  Private (Admin)
exports.createProject = async (req, res) => {
  try {
    const body = req.body || {};
    const projectCode = cleanText(body.project_code).toUpperCase();
    const title = cleanText(body.title);
    const categoryId = toNumber(body.category_id, 0);
    const technology = cleanText(body.technology);
    const shortDescription = cleanText(body.short_description);
    const abstract = cleanText(body.abstract);

    if (!projectCode || !title || !categoryId || !technology || !shortDescription || !abstract) {
      return res.status(400).json({ success: false, message: 'Project code, title, category, technology, short description and abstract are required.' });
    }

    const [categories] = await pool.execute('SELECT id, slug FROM categories WHERE id = ?', [categoryId]);
    if (categories.length === 0) {
      return res.status(400).json({ success: false, message: 'The selected category does not exist.' });
    }

    // Use an explicitly supplied domain when present; otherwise derive the one
    // domain that owns this category. No text/keyword inference is involved.
    const requestedDomain = normalizeDomain(body.domain_slug ?? body.domain ?? body.domain_id);
    const domainSlug = requestedDomain || domainForProject({
      project_code: projectCode,
      category_slug: categories[0].slug,
      category_id: categoryId
    }) || null;

    const [existingCodes] = await pool.execute('SELECT id FROM projects WHERE project_code = ?', [projectCode]);
    if (existingCodes.length > 0) {
      return res.status(400).json({ success: false, message: `Project code "${projectCode}" already exists.` });
    }

    const price = toNumber(body.price, 1999);
    const originalPrice = body.original_price === undefined || body.original_price === ''
      ? Math.round(price * 1.5)
      : toNumber(body.original_price, price);
    if (price < 0 || originalPrice < 0) {
      return res.status(400).json({ success: false, message: 'Prices cannot be negative.' });
    }

    const videoUrl = cleanVideoUrl(body.demo_video_url);
    if (videoUrl === false) {
      return res.status(400).json({ success: false, message: 'Demo video must be a valid http(s) link or an uploaded /uploads/ file.' });
    }

    const cardFile = getUploadedFile(req.files, 'card_image');
    const paperFile = getUploadedFile(req.files, 'base_paper');
    const videoFile = getUploadedFile(req.files, 'video_file');
    const screenshotFiles = req.files?.screenshots || [];
    const sourceCodeFile = getUploadedFile(req.files, 'source_code');
    const sourceFiles = req.files?.source_files || [];

    const imageUrl = cardFile ? uploadedFileUrl(cardFile) : cleanUrl(body.image_url);
    const basePaperUrl = paperFile ? uploadedFileUrl(paperFile) : cleanUrl(body.base_paper_url);
    const demoVideoUrl = videoFile ? uploadedFileUrl(videoFile) : videoUrl;

    let slug = slugify(title, projectCode);
    const [existingSlugs] = await pool.execute('SELECT id FROM projects WHERE slug = ?', [slug]);
    if (existingSlugs.length > 0) {
      slug = `${slug}-${Date.now().toString().slice(-5)}`;
    }

    const [result] = await pool.execute(`
      INSERT INTO projects (
        project_code, title, slug, category_id, domain_slug, technology, ieee_year,
        price, original_price, short_description, abstract, introduction,
        problem_statement, existing_system, proposed_system, modules,
        key_features, software_requirements, hardware_requirements,
        demo_video_url, base_paper_url, image_url, is_featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      projectCode,
      title,
      slug,
      categoryId,
      domainSlug,
      technology,
      toNumber(body.ieee_year, new Date().getFullYear()),
      price,
      originalPrice,
      shortDescription,
      abstract,
      cleanLongText(body.introduction),
      cleanLongText(body.problem_statement),
      cleanLongText(body.existing_system),
      cleanLongText(body.proposed_system),
      normalizeList(body.modules) ?? '[]',
      normalizeList(body.key_features) ?? '[]',
      cleanLongText(body.software_requirements),
      cleanLongText(body.hardware_requirements),
      demoVideoUrl,
      basePaperUrl,
      imageUrl,
      toBool(body.is_featured, 0),
      toBool(body.is_active, 1)
    ]);

    for (const file of screenshotFiles) {
      const fileUrl = uploadedFileUrl(file);
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'screenshot', ?, ?, 1)
      `, [result.insertId, file.originalname, fileUrl.replace(/^\/uploads\//, ''), `${Math.round(file.size / 1024)} KB`]);
    }

    if (basePaperUrl) {
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'base_paper', ?, ?, 0)
      `, [
        result.insertId,
        paperFile?.originalname || 'IEEE Base Paper.pdf',
        basePaperUrl.replace(/^\/uploads\//, ''),
        `${Math.round((paperFile?.size || 0) / 1024)} KB`
      ]);
    }

    // Private source package files. These are never exposed on the public site
    // and are only streamed after a verified purchase is confirmed.
    if (sourceCodeFile) {
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'source_code', ?, ?, 0)
      `, [
        result.insertId,
        sourceCodeFile.originalname,
        uploadedFileUrl(sourceCodeFile).replace(/^\/uploads\//, ''),
        `${Math.round(sourceCodeFile.size / 1024)} KB`
      ]);
    }
    for (const file of sourceFiles) {
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'source_code', ?, ?, 0)
      `, [
        result.insertId,
        file.originalname,
        uploadedFileUrl(file).replace(/^\/uploads\//, ''),
        `${Math.round(file.size / 1024)} KB`
      ]);
    }

    return res.status(201).json({
      success: true,
      message: 'Project created successfully!',
      projectId: result.insertId,
      slug,
      projectUrl: `/projects/${slug}`
    });
  } catch (error) {
    console.error('CreateProject Error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating project.' });
  }
};

// @desc    Update an Existing Project
// @route   PUT /api/admin/projects/:id
// @access  Private (Admin)
exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM projects WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const current = rows[0];
    const body = req.body || {};
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const filesToDelete = [];

    const projectCode = has('project_code')
      ? (cleanText(body.project_code).toUpperCase() || current.project_code)
      : current.project_code;
    const title = has('title') ? (cleanText(body.title) || current.title) : current.title;
    const categoryId = has('category_id') ? toNumber(body.category_id, current.category_id) : current.category_id;
    const technology = has('technology') ? (cleanText(body.technology) || current.technology) : current.technology;
    const shortDescription = has('short_description') ? cleanText(body.short_description) : current.short_description;
    const abstract = has('abstract') ? cleanText(body.abstract) : current.abstract;

    if (!projectCode || !title || !categoryId || !technology || !shortDescription || !abstract) {
      return res.status(400).json({ success: false, message: 'Project code, title, category, technology, short description and abstract are required.' });
    }

    const [categories] = await pool.execute('SELECT id, slug FROM categories WHERE id = ?', [categoryId]);
    if (categories.length === 0) {
      return res.status(400).json({ success: false, message: 'The selected category does not exist.' });
    }

    // Keep an existing explicit assignment unless the admin deliberately
    // changes it; never overwrite it with a category guess on a normal edit.
    const hasDomainInput = has('domain_slug') || has('domain') || has('domain_id');
    const requestedDomain = hasDomainInput
      ? normalizeDomain(body.domain_slug ?? body.domain ?? body.domain_id)
      : null;
    const domainSlug = requestedDomain
      || current.domain_slug
      || domainForProject({
        project_code: projectCode,
        category_slug: categories[0].slug,
        category_id: categoryId
      })
      || null;

    const [existingCodes] = await pool.execute('SELECT id FROM projects WHERE project_code = ? AND id <> ?', [projectCode, id]);
    if (existingCodes.length > 0) {
      return res.status(400).json({ success: false, message: `Project code "${projectCode}" already exists.` });
    }

    const price = has('price') ? toNumber(body.price, Number(current.price)) : Number(current.price);
    const originalPrice = has('original_price')
      ? (body.original_price === '' ? null : toNumber(body.original_price, Number(current.original_price || price)))
      : (current.original_price === null ? null : Number(current.original_price));
    if (price < 0 || (originalPrice !== null && originalPrice < 0)) {
      return res.status(400).json({ success: false, message: 'Prices cannot be negative.' });
    }

    let requestedVideoUrl = has('demo_video_url') ? cleanVideoUrl(body.demo_video_url) : current.demo_video_url;
    if (requestedVideoUrl === false) {
      return res.status(400).json({ success: false, message: 'Demo video must be a valid http(s) link or an uploaded /uploads/ file.' });
    }

    const cardFile = getUploadedFile(req.files, 'card_image');
    const paperFile = getUploadedFile(req.files, 'base_paper');
    const videoFile = getUploadedFile(req.files, 'video_file');
    const screenshotFiles = req.files?.screenshots || [];
    const sourceCodeFile = getUploadedFile(req.files, 'source_code');
    const sourceFiles = req.files?.source_files || [];

    let imageUrl = current.image_url || null;
    if (cardFile) {
      imageUrl = uploadedFileUrl(cardFile);
      if (current.image_url && current.image_url !== imageUrl) filesToDelete.push(current.image_url);
    } else if (has('image_url')) {
      imageUrl = cleanUrl(body.image_url);
      if (current.image_url && current.image_url !== imageUrl) filesToDelete.push(current.image_url);
    }

    let basePaperUrl = current.base_paper_url || null;
    if (paperFile) {
      basePaperUrl = uploadedFileUrl(paperFile);
      if (current.base_paper_url && current.base_paper_url !== basePaperUrl) filesToDelete.push(current.base_paper_url);
    } else if (has('base_paper_url')) {
      basePaperUrl = cleanUrl(body.base_paper_url);
      if (current.base_paper_url && current.base_paper_url !== basePaperUrl) filesToDelete.push(current.base_paper_url);
    }

    let demoVideoUrl = requestedVideoUrl;
    if (videoFile) {
      demoVideoUrl = uploadedFileUrl(videoFile);
      if (current.demo_video_url?.startsWith('/uploads/') && current.demo_video_url !== demoVideoUrl) {
        filesToDelete.push(current.demo_video_url);
      }
    } else if (has('demo_video_url') && current.demo_video_url?.startsWith('/uploads/') && current.demo_video_url !== demoVideoUrl) {
      filesToDelete.push(current.demo_video_url);
    }

    let slug = current.slug;
    if (title !== current.title || projectCode !== current.project_code) {
      slug = slugify(title, projectCode);
      const [existingSlugs] = await pool.execute('SELECT id FROM projects WHERE slug = ? AND id <> ?', [slug, id]);
      if (existingSlugs.length > 0) slug = `${slug}-${id}`;
    }

    const deletedFileIds = [...new Set([
      ...parseJsonArray(body.delete_file_ids),
      ...(body.delete_file_id ? [Number(body.delete_file_id)] : [])
    ])].filter(Number.isInteger);
    if (deletedFileIds.length > 0) {
      const placeholders = deletedFileIds.map(() => '?').join(',');
      const [files] = await pool.execute(
        `SELECT id, file_path FROM project_files WHERE project_id = ? AND id IN (${placeholders})`,
        [id, ...deletedFileIds]
      );
      if (files.length > 0) {
        await pool.execute(
          `DELETE FROM project_files WHERE project_id = ? AND id IN (${placeholders})`,
          [id, ...deletedFileIds]
        );
        files.forEach((file) => filesToDelete.push(fileUrlFromStoredPath(file.file_path)));
      }
    }

    // Source package uploads: replace an existing complete ZIP, otherwise add
    // the new files. Individual source files are appended to the same package.
    const [sourceRows] = await pool.execute(
      "SELECT id, file_name, file_path FROM project_files WHERE project_id = ? AND file_type = 'source_code' ORDER BY id",
      [id]
    );
    if (sourceCodeFile) {
      const sourcePath = uploadedFileUrl(sourceCodeFile).replace(/^\/uploads\//, '');
      const sourceSize = `${Math.round(sourceCodeFile.size / 1024)} KB`;
      const existingZip = sourceRows.find(
        (row) => /\.zip$/i.test(row.file_path) && !deletedFileIds.includes(Number(row.id))
      );
      if (existingZip) {
        filesToDelete.push(fileUrlFromStoredPath(existingZip.file_path));
        await pool.execute(
          'UPDATE project_files SET file_name = ?, file_path = ?, file_size = ? WHERE id = ? AND project_id = ?',
          [sourceCodeFile.originalname, sourcePath, sourceSize, existingZip.id, id]
        );
      } else {
        await pool.execute(`
          INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
          VALUES (?, ?, 'source_code', ?, ?, 0)
        `, [id, sourceCodeFile.originalname, sourcePath, sourceSize]);
      }
    }
    for (const file of sourceFiles) {
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'source_code', ?, ?, 0)
      `, [
        id,
        file.originalname,
        uploadedFileUrl(file).replace(/^\/uploads\//, ''),
        `${Math.round(file.size / 1024)} KB`
      ]);
    }

    const [paperRows] = await pool.execute(
      "SELECT id, file_path FROM project_files WHERE project_id = ? AND file_type = 'base_paper' ORDER BY id DESC LIMIT 1",
      [id]
    );
    let existingPaperRow = paperRows[0] || null;
    if (existingPaperRow && deletedFileIds.includes(Number(existingPaperRow.id))) {
      existingPaperRow = null;
      if (!paperFile) basePaperUrl = null;
    }

    if (paperFile && basePaperUrl) {
      const paperPath = basePaperUrl.replace(/^\/uploads\//, '');
      const paperSize = `${Math.round(paperFile.size / 1024)} KB`;
      if (existingPaperRow) {
        await pool.execute(
          'UPDATE project_files SET file_name = ?, file_path = ?, file_size = ? WHERE id = ? AND project_id = ?',
          [paperFile.originalname, paperPath, paperSize, existingPaperRow.id, id]
        );
      } else {
        await pool.execute(`
          INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
          VALUES (?, ?, 'base_paper', ?, ?, 0)
        `, [id, paperFile.originalname, paperPath, paperSize]);
      }
    } else if (has('base_paper_url') && !basePaperUrl && existingPaperRow) {
      await pool.execute('DELETE FROM project_files WHERE id = ? AND project_id = ?', [existingPaperRow.id, id]);
    }

    await pool.execute(`
      UPDATE projects SET
        project_code = ?, title = ?, slug = ?, category_id = ?, domain_slug = ?, technology = ?, ieee_year = ?,
        price = ?, original_price = ?, short_description = ?, abstract = ?, introduction = ?,
        problem_statement = ?, existing_system = ?, proposed_system = ?, modules = ?,
        key_features = ?, software_requirements = ?, hardware_requirements = ?,
        demo_video_url = ?, base_paper_url = ?, image_url = ?, is_featured = ?, is_active = ?
      WHERE id = ?
    `, [
      projectCode,
      title,
      slug,
      categoryId,
      domainSlug,
      technology,
      has('ieee_year') ? toNumber(body.ieee_year, current.ieee_year) : current.ieee_year,
      price,
      originalPrice,
      shortDescription,
      abstract,
      has('introduction') ? cleanLongText(body.introduction) : current.introduction,
      has('problem_statement') ? cleanLongText(body.problem_statement) : current.problem_statement,
      has('existing_system') ? cleanLongText(body.existing_system) : current.existing_system,
      has('proposed_system') ? cleanLongText(body.proposed_system) : current.proposed_system,
      has('modules') ? normalizeList(body.modules) : current.modules,
      has('key_features') ? normalizeList(body.key_features) : current.key_features,
      has('software_requirements') ? cleanLongText(body.software_requirements) : current.software_requirements,
      has('hardware_requirements') ? cleanLongText(body.hardware_requirements) : current.hardware_requirements,
      demoVideoUrl,
      basePaperUrl,
      imageUrl,
      has('is_featured') ? toBool(body.is_featured, 0) : current.is_featured,
      has('is_active') ? toBool(body.is_active, 0) : current.is_active,
      id
    ]);

    for (const file of screenshotFiles) {
      const fileUrl = uploadedFileUrl(file);
      await pool.execute(`
        INSERT INTO project_files (project_id, file_name, file_type, file_path, file_size, is_public)
        VALUES (?, ?, 'screenshot', ?, ?, 1)
      `, [id, file.originalname, fileUrl.replace(/^\/uploads\//, ''), `${Math.round(file.size / 1024)} KB`]);
    }

    filesToDelete.forEach(deleteStoredFile);

    return res.json({
      success: true,
      message: 'Project updated successfully! Changes are now live on the public website.',
      slug,
      projectUrl: `/projects/${slug}`
    });
  } catch (error) {
    console.error('UpdateProject Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating project.' });
  }
};

// @desc    Delete or safely deactivate a Project
// @route   DELETE /api/admin/projects/:id
// @access  Private (Admin)
exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if there are orders for this project
    const [orders] = await pool.execute('SELECT id FROM orders WHERE project_id = ?', [id]);
    if (orders.length > 0) {
      // Existing purchase history must be preserved: hide it from public listings instead.
      await pool.execute('UPDATE projects SET is_active = 0 WHERE id = ?', [id]);
      return res.json({
        success: true,
        soft: true,
        message: 'Project has existing orders, so it was safely deactivated and removed from public listings. Purchase history is preserved.'
      });
    }

    const [files] = await pool.execute('SELECT file_path FROM project_files WHERE project_id = ?', [id]);
    const [rows] = await pool.execute('SELECT image_url, base_paper_url, demo_video_url FROM projects WHERE id = ?', [id]);
    await pool.execute('DELETE FROM projects WHERE id = ?', [id]);

    if (rows.length > 0) {
      [rows[0].image_url, rows[0].base_paper_url, rows[0].demo_video_url].forEach(deleteStoredFile);
    }
    files.forEach((file) => deleteStoredFile(fileUrlFromStoredPath(file.file_path)));

    return res.json({ success: true, message: 'Project deleted successfully!' });
  } catch (error) {
    console.error('DeleteProject Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting project.' });
  }
};

// @desc    Restore a deactivated project
// @route   POST /api/admin/projects/:id/restore
// @access  Private (Admin)
exports.restoreProject = async (req, res) => {
  try {
    const [result] = await pool.execute('UPDATE projects SET is_active = 1 WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    return res.json({ success: true, message: 'Project restored and published on the public website.' });
  } catch (error) {
    console.error('RestoreProject Error:', error);
    return res.status(500).json({ success: false, message: 'Server error restoring project.' });
  }
};

// @desc    Toggle featured / visibility without opening the full editor
// @route   PATCH /api/admin/projects/:id/status
// @access  Private (Admin)
exports.setProjectStatus = async (req, res) => {
  try {
    const body = req.body || {};
    const updates = [];
    const params = [];

    if (Object.prototype.hasOwnProperty.call(body, 'is_featured')) {
      updates.push('is_featured = ?');
      params.push(toBool(body.is_featured, 0));
    }
    if (Object.prototype.hasOwnProperty.call(body, 'is_active')) {
      updates.push('is_active = ?');
      params.push(toBool(body.is_active, 0));
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No status field was provided.' });
    }

    params.push(req.params.id);
    const [result] = await pool.execute(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    return res.json({ success: true, message: 'Project status updated and published.' });
  } catch (error) {
    console.error('SetProjectStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating project status.' });
  }
};

// @desc    Delete one project screenshot or attachment
// @route   DELETE /api/admin/projects/:id/files/:fileId
// @access  Private (Admin)
exports.deleteProjectFile = async (req, res) => {
  try {
    const { id, fileId } = req.params;
    const [files] = await pool.execute(
      'SELECT id, file_path FROM project_files WHERE id = ? AND project_id = ?',
      [fileId, id]
    );
    if (files.length === 0) {
      return res.status(404).json({ success: false, message: 'Project file not found.' });
    }

    await pool.execute('DELETE FROM project_files WHERE id = ? AND project_id = ?', [fileId, id]);
    deleteStoredFile(fileUrlFromStoredPath(files[0].file_path));

    return res.json({ success: true, message: 'Project file removed successfully.' });
  } catch (error) {
    console.error('DeleteProjectFile Error:', error);
    return res.status(500).json({ success: false, message: 'Server error removing project file.' });
  }
};

// ===================================================================
// ADMIN ORDER & PAYMENT VERIFICATION MANAGEMENT
// ===================================================================

// @desc    Get All Orders with filtering
// @route   GET /api/admin/orders
// @access  Private (Admin)
exports.getAdminOrders = async (req, res) => {
  try {
    const { status } = req.query;
    let whereClause = '';
    const params = [];

    if (status && ['pending', 'verified', 'rejected'].includes(status)) {
      whereClause = 'WHERE o.status = ?';
      params.push(status);
    }

    const [orders] = await pool.execute(`
      SELECT 
        o.id as order_id, o.order_number, o.amount, o.original_amount, o.discount_amount,
        o.discount_id, o.discount_name, o.discount_type, o.discount_value, o.discount_percent,
        o.status as order_status, o.notes, o.created_at,
        u.id as user_id, u.name as student_name, u.email as student_email, u.phone as student_phone, u.college as student_college,
        p.id as project_id, p.project_code, p.title as project_title, p.price,
        pay.id as payment_id, pay.transaction_id, pay.payment_method, pay.screenshot_url,
        pay.payment_status, pay.verified_at, pay.rejection_reason, pay.verified_by,
        inv.id as invoice_id, inv.invoice_number, inv.invoice_date
      FROM orders o
      JOIN users u ON o.user_id = u.id
      JOIN projects p ON o.project_id = p.id
      LEFT JOIN payments pay ON o.id = pay.order_id
      LEFT JOIN invoices inv ON inv.order_id = o.id
      ${whereClause}
      ORDER BY o.id DESC
    `, params);

    return res.json({ success: true, orders });
  } catch (error) {
    console.error('GetAdminOrders Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving orders.' });
  }
};

// @desc    Verify Payment (Mark as Paid & unlock downloads)
// @route   POST /api/admin/orders/:orderId/verify
// @access  Private (Admin)
exports.verifyOrderPayment = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { orderId } = req.params;
    const adminId = req.admin.id;

    const [orders] = await connection.execute('SELECT id, status, project_id, user_id FROM orders WHERE id = ?', [orderId]);
    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Update order status to verified
    await connection.execute("UPDATE orders SET status = 'verified' WHERE id = ?", [orderId]);

    // Update payment record
    await connection.execute(`
      UPDATE payments SET 
        payment_status = 'verified', 
        verified_by = ?, 
        verified_at = NOW(),
        rejection_reason = NULL
      WHERE order_id = ?
    `, [adminId, orderId]);

    await connection.commit();

    // Generate the paid invoice only after verification is durable. This helper
    // is idempotent: re-verifying an order returns its existing invoice and
    // never creates a duplicate. An invoice failure must not undo a successful
    // verification (the startup backfill will retry any missing invoices).
    let invoice = null;
    try {
      invoice = await ensureInvoiceForOrder(orderId);
    } catch (invoiceError) {
      console.error('Auto invoice generation warning:', invoiceError.message);
    }

    return res.json({
      success: true,
      message: invoice
        ? `Payment verified. Paid invoice ${invoice.invoice_number} has been generated and is available in the student's dashboard.`
        : 'Payment has been successfully verified! The student can now access and download all project files from their dashboard.',
      invoice: invoice
        ? { id: invoice.id, invoice_number: invoice.invoice_number }
        : null,
    });
  } catch (error) {
    await connection.rollback();
    console.error('VerifyPayment Error:', error);
    return res.status(500).json({ success: false, message: 'Server error verifying payment.' });
  } finally {
    connection.release();
  }
};

// @desc    Reject Order Payment
// @route   POST /api/admin/orders/:orderId/reject
// @access  Private (Admin)
exports.rejectOrderPayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason = 'Transaction ID or payment screenshot could not be verified in the bank statement.' } = req.body;
    const adminId = req.admin.id;

    // Update order status
    await pool.execute("UPDATE orders SET status = 'rejected' WHERE id = ?", [orderId]);

    // Update payment record
    await pool.execute(`
      UPDATE payments SET 
        payment_status = 'rejected', 
        verified_by = ?, 
        rejection_reason = ?,
        verified_at = NOW()
      WHERE order_id = ?
    `, [adminId, reason, orderId]);

    return res.json({
      success: true,
      message: 'Payment has been marked as rejected with the provided reason.'
    });
  } catch (error) {
    console.error('RejectPayment Error:', error);
    return res.status(500).json({ success: false, message: 'Server error rejecting payment.' });
  }
};

// ===================================================================
// ADMIN CATEGORY MANAGEMENT
// ===================================================================

exports.getAdminCategories = async (req, res) => {
  try {
    const [categories] = await pool.execute(`
      SELECT 
        c.*,
        COUNT(p.id) as project_count,
        SUM(p.is_active = 1) as active_project_count
      FROM categories c
      LEFT JOIN projects p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.display_order ASC, c.name ASC
    `);
    return res.json({ success: true, categories });
  } catch (error) {
    console.error('GetAdminCategories Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving categories.' });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const body = req.body || {};
    const name = cleanText(body.name);
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required.' });

    const slugInput = cleanText(body.slug);
    const slug = (slugInput || slugify(name)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)+/g, '');
    if (!slug) return res.status(400).json({ success: false, message: 'Category slug is invalid.' });

    const [existing] = await pool.execute('SELECT id FROM categories WHERE name = ? OR slug = ?', [name, slug]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'A category with this name or slug already exists.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO categories (name, slug, description, icon, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [name, slug, cleanText(body.description), cleanText(body.icon) || 'Layers', toNumber(body.display_order, 0), toBool(body.is_active, 1)]
    );

    return res.status(201).json({ success: true, message: 'Category created successfully!', id: result.insertId });
  } catch (error) {
    console.error('CreateCategory Error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating category.' });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const current = rows[0];
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const name = has('name') ? (cleanText(body.name) || current.name) : current.name;
    const slugInput = has('slug') ? cleanText(body.slug) : current.slug;
    const slug = (slugInput || slugify(name)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)+/g, '');

    const [existing] = await pool.execute('SELECT id FROM categories WHERE (name = ? OR slug = ?) AND id <> ?', [name, slug, id]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'A category with this name or slug already exists.' });
    }

    await pool.execute(`
      UPDATE categories SET
        name = ?, slug = ?, description = ?, icon = ?, display_order = ?, is_active = ?
      WHERE id = ?
    `, [
      name,
      slug,
      has('description') ? cleanText(body.description) : current.description,
      has('icon') ? (cleanText(body.icon) || 'Layers') : current.icon,
      has('display_order') ? toNumber(body.display_order, current.display_order) : current.display_order,
      has('is_active') ? toBool(body.is_active, 0) : current.is_active,
      id
    ]);

    return res.json({ success: true, message: 'Category updated successfully!' });
  } catch (error) {
    console.error('UpdateCategory Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating category.' });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const [projects] = await pool.execute('SELECT id FROM projects WHERE category_id = ?', [id]);
    if (projects.length > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete a category that still contains projects.' });
    }

    await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Category deleted successfully!' });
  } catch (error) {
    console.error('DeleteCategory Error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting category.' });
  }
};

// ===================================================================
// ADMIN STUDENT MANAGEMENT
// ===================================================================

exports.getAdminStudents = async (req, res) => {
  try {
    const [students] = await pool.execute(`
      SELECT 
        u.id, u.name, u.email, u.phone, u.college, u.department, u.graduation_year, u.is_active, u.created_at,
        COUNT(o.id) as total_orders,
        COALESCE(SUM(CASE WHEN o.status = 'verified' THEN o.amount ELSE 0 END), 0) as total_spent
      FROM users u
      LEFT JOIN orders o ON u.id = o.user_id
      GROUP BY u.id
      ORDER BY u.id DESC
    `);

    return res.json({ success: true, students });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error retrieving students.' });
  }
};

// ===================================================================
// ADMIN ENQUIRIES MANAGEMENT
// ===================================================================

exports.getAdminEnquiries = async (req, res) => {
  try {
    const [training] = await pool.execute('SELECT * FROM training_enquiries ORDER BY id DESC');
    const [contact] = await pool.execute('SELECT * FROM contact_enquiries ORDER BY id DESC');
    return res.json({ success: true, training, contact });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error retrieving enquiries.' });
  }
};

exports.updateEnquiryStatus = async (req, res) => {
  try {
    const { type, id } = req.params;
    const { status, admin_notes } = req.body;

    const table = type === 'training' ? 'training_enquiries' : 'contact_enquiries';
    await pool.execute(
      `UPDATE ${table} SET status = ?, admin_notes = COALESCE(?, admin_notes) WHERE id = ?`,
      [status, admin_notes, id]
    );

    return res.json({ success: true, message: 'Enquiry updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error updating enquiry.' });
  }
};

// ===================================================================
// ADMIN SETTINGS MANAGEMENT
// ===================================================================

exports.updateSiteSettings = async (req, res) => {
  try {
    const settings = req.body; // Key-value object
    for (const [key, value] of Object.entries(settings)) {
      await pool.execute(
        `INSERT INTO site_settings (setting_key, setting_value) 
         VALUES (?, ?) 
         ON DUPLICATE KEY UPDATE setting_value = ?`,
        [key, String(value), String(value)]
      );
    }
    return res.json({ success: true, message: 'Website settings updated successfully!' });
  } catch (error) {
    console.error('UpdateSettings Error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating site settings.' });
  }
};
