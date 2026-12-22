const pool = require('../config/db');
const path = require('path');
const fs = require('fs');
const { normalizeDomain, publicDomains } = require('../utils/domains');
const { buildZip } = require('../utils/zipWriter');
const {
  applyDiscountsToProjects,
  fetchActiveDiscounts,
  attachDiscountsToProjects,
} = require('../utils/discounts');

const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');

// Resolve any stored file path to a real file inside the uploads directory.
// Accepts "/uploads/...", "uploads/...", "code/..." and absolute uploads paths.
// Path traversal and files outside uploads are always rejected.
const resolveUploadedFile = (storedPath) => {
  if (!storedPath) return null;
  const raw = String(storedPath).trim().replace(/\\/g, '/');
  let relative = raw;

  if (/^\/uploads\//i.test(raw)) {
    relative = raw.slice('/uploads/'.length);
  } else if (/^uploads\//i.test(raw)) {
    relative = raw.replace(/^uploads\//i, '');
  } else if (path.isAbsolute(raw)) {
    const absolute = path.resolve(raw);
    const root = `${UPLOAD_ROOT}${path.sep}`;
    return absolute.startsWith(root) ? absolute : null;
  }

  const clean = relative.split('/').filter((part) => part && part !== '.' && part !== '..').join('/');
  if (!clean) return null;

  const absolute = path.resolve(UPLOAD_ROOT, clean);
  const root = `${UPLOAD_ROOT}${path.sep}`;
  return absolute.startsWith(root) ? absolute : null;
};

const safeFileName = (value, fallback) => {
  const cleaned = String(value || '')
    .replace(/[/\\]/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
};

const sendBinaryFile = (res, absolutePath, contentType, downloadName) => {
  const stat = fs.statSync(absolutePath);
  res.status(200);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Cache-Control', 'private, no-store');
  const stream = fs.createReadStream(absolutePath);
  stream.on('error', (error) => {
    console.error('File stream error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Unable to read the requested file.' });
    }
    return res.destroy(error);
  });
  return stream.pipe(res);
};

// @desc    Get All Projects with Filtering, Searching, Sorting & Pagination
// @route   GET /api/projects
// @access  Public
exports.getAllProjects = async (req, res) => {
  try {
    const {
      search,
      category,
      technology,
      year,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 12,
      featured,
      domain
    } = req.query;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const params = [];
    let whereClauses = ['p.is_active = 1'];

    // Search by title, code, technology, or short description
    if (search && search.trim() !== '') {
      whereClauses.push('(p.title LIKE ? OR p.project_code LIKE ? OR p.technology LIKE ? OR p.short_description LIKE ?)');
      const searchTerm = `%${search.trim()}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Filter by category slug or ID
    if (category && category !== 'all') {
      if (!isNaN(category)) {
        whereClauses.push('p.category_id = ?');
        params.push(parseInt(category, 10));
      } else {
        whereClauses.push('c.slug = ?');
        params.push(category.trim());
      }
    }

    // Filter by the project's ASSIGNED domain (slug or numeric domain id).
    // Never infer a domain from title / description / technology / keywords.
    const domainSlug = normalizeDomain(domain);
    if (domainSlug) {
      whereClauses.push('p.domain_slug = ?');
      params.push(domainSlug);
    }

    // Filter by Technology
    if (technology && technology.trim() !== '') {
      whereClauses.push('p.technology LIKE ?');
      params.push(`%${technology.trim()}%`);
    }

    // Filter by IEEE publication year
    if (year && !isNaN(year)) {
      whereClauses.push('p.ieee_year = ?');
      params.push(parseInt(year, 10));
    }

    // Filter by Price range
    if (minPrice && !isNaN(minPrice)) {
      whereClauses.push('p.price >= ?');
      params.push(parseFloat(minPrice));
    }
    if (maxPrice && !isNaN(maxPrice)) {
      whereClauses.push('p.price <= ?');
      params.push(parseFloat(maxPrice));
    }

    // Featured only
    if (featured === 'true' || featured === '1') {
      whereClauses.push('p.is_featured = 1');
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Sorting
    let orderSql = 'ORDER BY p.id DESC';
    if (sort === 'price_asc') {
      orderSql = 'ORDER BY p.price ASC';
    } else if (sort === 'price_desc') {
      orderSql = 'ORDER BY p.price DESC';
    } else if (sort === 'year_desc') {
      orderSql = 'ORDER BY p.ieee_year DESC, p.id DESC';
    } else if (sort === 'title_asc') {
      orderSql = 'ORDER BY p.title ASC';
    } else if (sort === 'featured') {
      orderSql = 'ORDER BY p.is_featured DESC, p.id DESC';
    }

    // Count total matching items
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereSql}
    `;
    const [countResult] = await pool.execute(countQuery, params);
    const total = countResult[0].total;

    // Fetch paginated projects
    const query = `
      SELECT 
        p.id, p.project_code, p.title, p.slug, p.category_id, p.domain_slug,
        p.technology, p.ieee_year, p.price, p.original_price, 
        p.short_description, p.demo_video_url, p.base_paper_url, p.image_url,
        p.is_featured, p.views_count, p.downloads_count, p.rating, p.reviews_count, p.created_at,
        c.name as category_name, c.slug as category_slug, c.icon as category_icon
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereSql}
      ${orderSql}
      LIMIT ? OFFSET ?
    `;

    // mysql2 requires numbers for LIMIT and OFFSET
    const queryParams = [...params, parseInt(limit, 10), parseInt(offset, 10)];
    const [projects] = await pool.query(query, queryParams);
    const pricedProjects = await applyDiscountsToProjects(projects, pool);

    return res.json({
      success: true,
      projects: pricedProjects,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10))
      }
    });
  } catch (error) {
    console.error('GetAllProjects Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving projects.', error: error.message });
  }
};

// @desc    Get Featured Projects for Homepage
// @route   GET /api/projects/featured
// @access  Public
exports.getFeaturedProjects = async (req, res) => {
  try {
    const domainSlug = normalizeDomain(req.query.domain);
    const params = [];
    let domainClause = '';
    if (domainSlug) {
      domainClause = ' AND p.domain_slug = ?';
      params.push(domainSlug);
    }

    const [projects] = await pool.execute(
      `SELECT 
        p.id, p.project_code, p.title, p.slug, p.category_id, p.domain_slug,
        p.technology, p.ieee_year, p.price, p.original_price, 
        p.short_description, p.demo_video_url, p.base_paper_url, p.image_url,
        p.is_featured, p.rating, p.reviews_count, c.name as category_name, c.slug as category_slug
       FROM projects p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1 AND p.is_featured = 1${domainClause}
       ORDER BY p.id DESC
       LIMIT 6`,
      params
    );

    const pricedProjects = await applyDiscountsToProjects(projects, pool);
    return res.json({ success: true, projects: pricedProjects });
  } catch (error) {
    console.error('GetFeaturedProjects Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving featured projects.' });
  }
};

// @desc    Get All Categories with project counts
// @route   GET /api/projects/categories
// @access  Public
exports.getCategories = async (req, res) => {
  try {
    const domainSlug = normalizeDomain(req.query.domain);
    const params = [];
    let joinCondition = 'p.is_active = 1';
    if (domainSlug) {
      joinCondition += ' AND p.domain_slug = ?';
      params.push(domainSlug);
    }

    const [categories] = await pool.execute(
      `SELECT 
        c.id, c.name, c.slug, c.description, c.icon, c.display_order,
        COUNT(p.id) as project_count
       FROM categories c
       LEFT JOIN projects p ON c.id = p.category_id AND ${joinCondition}
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.name ASC`,
      params
    );

    return res.json({ success: true, categories });
  } catch (error) {
    console.error('GetCategories Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving categories.' });
  }
};

// @desc    Get Public Domain Catalogue
// @route   GET /api/projects/domains
// @access  Public
exports.getDomains = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, domains: publicDomains() });
  } catch (error) {
    console.error('GetDomains Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving domains.' });
  }
};

// @desc    Get Single Project Details by Slug or Project Code
// @route   GET /api/projects/:identifier
// @access  Public
exports.getProjectDetails = async (req, res) => {
  try {
    const { identifier } = req.params;

    // Check by slug or project_code or id
    const [rows] = await pool.execute(
      `SELECT 
        p.*, 
        c.name as category_name, c.slug as category_slug, c.icon as category_icon
       FROM projects p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE (p.slug = ? OR p.project_code = ? OR p.id = ?) AND p.is_active = 1`,
      [identifier, identifier, isNaN(identifier) ? 0 : parseInt(identifier, 10)]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = rows[0];

    // Increment views count
    await pool.execute('UPDATE projects SET views_count = views_count + 1 WHERE id = ?', [project.id]);

    // Parse JSON fields if stored as strings
    try {
      project.modules = project.modules ? JSON.parse(project.modules) : [];
    } catch (e) {
      project.modules = project.modules ? [project.modules] : [];
    }
    try {
      project.key_features = project.key_features ? JSON.parse(project.key_features) : [];
    } catch (e) {
      project.key_features = project.key_features ? [project.key_features] : [];
    }

    // Fetch related files (e.g. screenshots, attachments)
    const [files] = await pool.execute(
      `SELECT id, file_name, file_type, file_path, file_size, is_public
       FROM project_files
       WHERE project_id = ? AND is_public = 1`,
      [project.id]
    );
    project.files = files;

    // Fetch related projects from the same category
    const [related] = await pool.execute(
      `SELECT 
        id, project_code, title, slug, price, original_price, technology, ieee_year, base_paper_url, demo_video_url, image_url
       FROM projects 
       WHERE category_id = ? AND id != ? AND is_active = 1
       LIMIT 3`,
      [project.category_id, project.id]
    );
    // Apply the same live campaign rules to the main project and its related
    // cards. The stored catalogue prices are never modified.
    const discounts = await fetchActiveDiscounts(pool);
    const [pricedProject] = attachDiscountsToProjects([project], discounts);
    pricedProject.relatedProjects = attachDiscountsToProjects(related, discounts);

    return res.json({ success: true, project: pricedProject });
  } catch (error) {
    console.error('GetProjectDetails Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving project details.' });
  }
};

// @desc    Download IEEE Base Paper PDF (public, only real uploaded PDFs)
// @route   GET /api/projects/:id/base-paper
// @access  Public
exports.downloadBasePaper = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT project_code, slug, base_paper_url FROM projects WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = rows[0];
    const [fileRows] = await pool.execute(
      "SELECT file_name, file_path FROM project_files WHERE project_id = ? AND file_type = 'base_paper' ORDER BY id DESC",
      [id]
    );

    // Prefer the row recorded in project_files, then fall back to the
    // project's base_paper_url. Both must resolve to a real PDF in uploads.
    const candidates = [
      ...fileRows.map((file) => file.file_path),
      project.base_paper_url
    ];

    for (const candidate of candidates) {
      const absolute = resolveUploadedFile(candidate);
      if (!absolute || !fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) continue;
      if (path.extname(absolute).toLowerCase() !== '.pdf') continue;

      const downloadName = safeFileName(
        `${project.project_code || project.slug || 'project'}_IEEE_Base_Paper.pdf`,
        'IEEE_Base_Paper.pdf'
      );
      return sendBinaryFile(res, absolute, 'application/pdf', downloadName);
    }

    return res.status(404).json({
      success: false,
      message: 'The IEEE base paper PDF has not been uploaded for this project yet. Please contact support at 97893-39435.'
    });
  } catch (error) {
    console.error('DownloadBasePaper Error:', error);
    return res.status(500).json({ success: false, message: 'Server error downloading base paper.' });
  }
};

// @desc    Secure download of a purchased project's real source package.
//          Serves an uploaded ZIP directly, or builds a ZIP from every real
//          file the admin uploaded for the project. Never returns a fake file.
// @route   GET /api/projects/:id/download-purchased
// @access  Private (student with a verified order only)
exports.downloadPurchasedProjectFile = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Authentication is enforced by `protect`; payment is enforced here.
    const [orders] = await pool.execute(
      `SELECT o.id, o.order_number, o.status, p.project_code, p.slug
       FROM orders o
       JOIN projects p ON o.project_id = p.id
       WHERE o.user_id = ? AND o.project_id = ? AND o.status = 'verified'
       LIMIT 1`,
      [userId, id]
    );

    if (orders.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You have not purchased this project or your payment is still pending verification by our admin team.'
      });
    }

    const order = orders[0];

    // Every file type that belongs in a source package. Paths are never
    // hard-coded — they come from the project_files records.
    const [fileRows] = await pool.execute(
      `SELECT id, file_name, file_path, file_type FROM project_files
       WHERE project_id = ? AND file_type IN ('source_code', 'documentation', 'ppt')
       ORDER BY FIELD(file_type, 'source_code', 'documentation', 'ppt'), id`,
      [id]
    );

    const available = [];
    for (const file of fileRows) {
      const absolute = resolveUploadedFile(file.file_path);
      if (!absolute || !fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) continue;
      if (fs.statSync(absolute).size === 0) continue;
      available.push({ ...file, absolutePath: absolute });
    }

    if (available.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'The source code package for this project has not been uploaded yet. Please contact support at 97893-39435 so it can be attached to your account.'
      });
    }

    const zipName = `${safeFileName(order.slug || order.project_code, order.project_code)}.zip`;

    // An admin-uploaded complete ZIP is delivered exactly as stored.
    const completeZip = available.find(
      (file) => path.extname(file.absolutePath).toLowerCase() === '.zip'
    );
    if (completeZip) {
      await pool.execute('UPDATE projects SET downloads_count = downloads_count + 1 WHERE id = ?', [id]);
      return sendBinaryFile(res, completeZip.absolutePath, 'application/zip', zipName);
    }

    // Otherwise aggregate all real uploaded files into a genuine ZIP.
    const entries = available.map((file, index) => ({
      name: `${String(index + 1).padStart(2, '0')}-${path.basename(file.file_name || path.basename(file.absolutePath))}`,
      data: fs.readFileSync(file.absolutePath)
    }));
    const archive = buildZip(entries);

    await pool.execute('UPDATE projects SET downloads_count = downloads_count + 1 WHERE id = ?', [id]);
    res.status(200);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
    res.setHeader('Content-Length', archive.length);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(archive);
  } catch (error) {
    console.error('DownloadPurchased Error:', error);
    return res.status(500).json({ success: false, message: 'Server error processing file download.' });
  }
};
