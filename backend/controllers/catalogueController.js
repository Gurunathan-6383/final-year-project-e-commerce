const pool = require('../config/db');
const { parseMatchers, syncProjectTaxonomy } = require('../utils/catalogue');

const VALID_TYPES = new Set(['degree', 'department', 'domain', 'category', 'technology']);

const slugify = (value = '') => String(value)
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)+/g, '');

const toList = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (!value) return [];
  return String(value).split(/[\n,;]/).map((item) => item.trim()).filter(Boolean);
};

const matchersFromBody = (body = {}) => {
  if (body.matchers) return parseMatchers(body.matchers);
  return {
    domains: toList(body.domains),
    categories: toList(body.categories),
    technologies: toList(body.technologies),
  };
};

const normalizeGroupRow = (row) => ({
  ...row,
  matchers: parseMatchers(row.matchers),
  is_active: Boolean(row.is_active),
  is_fallback: Boolean(row.is_fallback),
  project_count: Number(row.project_count || 0),
});

const fetchGroups = async (includeInactive = false) => {
  const [rows] = await pool.execute(`
    SELECT g.*, COUNT(DISTINCT pc.project_id) AS project_count
    FROM catalogue_groups g
    LEFT JOIN project_catalogue pc ON pc.group_slug = g.slug
    LEFT JOIN projects p ON p.id = pc.project_id AND p.is_active = 1
    ${includeInactive ? '' : 'WHERE g.is_active = 1'}
    GROUP BY g.id
    ORDER BY FIELD(g.type, 'degree', 'department', 'domain', 'category', 'technology'),
             g.display_order ASC, g.name ASC
  `);
  return rows.map(normalizeGroupRow);
};

const buildCatalogue = (groups) => {
  const degrees = groups
    .filter((group) => group.type === 'degree')
    .map((degree) => ({
      ...degree,
      children: groups.filter((group) => group.degree_slug === degree.slug && group.type !== 'degree'),
    }));

  return {
    degrees,
    departments: groups.filter((group) => group.type === 'department'),
    domains: groups.filter((group) => group.type === 'domain'),
    categories: groups.filter((group) => group.type === 'category'),
    technologies: groups.filter((group) => group.type === 'technology'),
  };
};

// @desc    Public site taxonomy for navigation and filters
// @route   GET /api/catalogue
// @access  Public
exports.getCatalogue = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const groups = await fetchGroups(false);
    return res.json({ success: true, groups, ...buildCatalogue(groups) });
  } catch (error) {
    console.error('GetCatalogue Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load the site catalogue.' });
  }
};

// @desc    Public technology filter options
// @route   GET /api/catalogue/technologies
// @access  Public
exports.getTechnologies = async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT g.slug, g.name, COUNT(DISTINCT pc.project_id) AS project_count
      FROM catalogue_groups g
      LEFT JOIN project_catalogue pc ON pc.group_slug = g.slug
      LEFT JOIN projects p ON p.id = pc.project_id AND p.is_active = 1
      WHERE g.type = 'technology' AND g.is_active = 1
      GROUP BY g.id
      ORDER BY g.display_order, g.name
    `);
    return res.json({ success: true, technologies: rows });
  } catch (error) {
    console.error('GetTechnologies Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load technologies.' });
  }
};

// @desc    Admin taxonomy list (including hidden entries)
// @route   GET /api/admin/catalogue
// @access  Admin
exports.getAdminCatalogue = async (req, res) => {
  try {
    const groups = await fetchGroups(true);
    return res.json({ success: true, groups, ...buildCatalogue(groups) });
  } catch (error) {
    console.error('GetAdminCatalogue Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load site structure.' });
  }
};

// @desc    Create a degree / department / domain / category / technology entry
// @route   POST /api/admin/catalogue
// @access  Admin
exports.createCatalogueGroup = async (req, res) => {
  try {
    const type = String(req.body.type || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();
    const slug = slugify(req.body.slug || name);

    if (!VALID_TYPES.has(type) || !name || !slug) {
      return res.status(400).json({ success: false, message: 'A valid type, name and slug are required.' });
    }

    const matchers = matchersFromBody(req.body);
    await pool.execute(`
      INSERT INTO catalogue_groups
        (type, slug, name, degree_slug, parent_slug, description, icon, matchers, is_fallback, display_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      type,
      slug,
      name,
      req.body.degree_slug || null,
      req.body.parent_slug || null,
      req.body.description || null,
      req.body.icon || 'Layers',
      JSON.stringify(matchers),
      req.body.is_fallback ? 1 : 0,
      Number(req.body.display_order || 0),
      req.body.is_active === false || req.body.is_active === '0' ? 0 : 1,
    ]);

    await syncProjectTaxonomy(pool);
    return res.status(201).json({ success: true, message: `${type} created successfully.` });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'That slug already exists. Choose another one.' });
    }
    console.error('CreateCatalogueGroup Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to create this entry.' });
  }
};

// @desc    Update a taxonomy entry
// @route   PUT /api/admin/catalogue/:id
// @access  Admin
exports.updateCatalogueGroup = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.execute('SELECT * FROM catalogue_groups WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Catalogue entry not found.' });
    }

    const current = existing[0];
    const name = String(req.body.name ?? current.name).trim();
    const matchers = matchersFromBody(req.body);
    await pool.execute(`
      UPDATE catalogue_groups
      SET name = ?, degree_slug = ?, parent_slug = ?, description = ?, icon = ?,
          matchers = ?, is_fallback = ?, display_order = ?, is_active = ?
      WHERE id = ?
    `, [
      name || current.name,
      req.body.degree_slug ?? current.degree_slug,
      req.body.parent_slug ?? current.parent_slug,
      req.body.description ?? current.description,
      req.body.icon || current.icon,
      JSON.stringify(matchers),
      req.body.is_fallback === undefined ? current.is_fallback : (req.body.is_fallback ? 1 : 0),
      req.body.display_order === undefined ? current.display_order : Number(req.body.display_order),
      req.body.is_active === undefined ? current.is_active : (req.body.is_active ? 1 : 0),
      id,
    ]);

    await syncProjectTaxonomy(pool);
    return res.json({ success: true, message: 'Catalogue entry updated successfully.' });
  } catch (error) {
    console.error('UpdateCatalogueGroup Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update this entry.' });
  }
};

// @desc    Toggle visibility of a taxonomy entry
// @route   PATCH /api/admin/catalogue/:id/status
// @access  Admin
exports.setCatalogueStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const isActive = req.body.is_active ? 1 : 0;
    const [result] = await pool.execute('UPDATE catalogue_groups SET is_active = ? WHERE id = ?', [isActive, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Catalogue entry not found.' });
    }
    await syncProjectTaxonomy(pool);
    return res.json({ success: true, message: isActive ? 'Entry is now visible.' : 'Entry is now hidden.' });
  } catch (error) {
    console.error('SetCatalogueStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update visibility.' });
  }
};

// @desc    Delete a taxonomy entry and its project mappings
// @route   DELETE /api/admin/catalogue/:id
// @access  Admin
exports.deleteCatalogueGroup = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.execute('SELECT slug FROM catalogue_groups WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Catalogue entry not found.' });
    }
    await pool.execute('DELETE FROM project_catalogue WHERE group_slug = ?', [rows[0].slug]);
    await pool.execute('DELETE FROM catalogue_groups WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Catalogue entry deleted.' });
  } catch (error) {
    console.error('DeleteCatalogueGroup Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to delete this entry.' });
  }
};
