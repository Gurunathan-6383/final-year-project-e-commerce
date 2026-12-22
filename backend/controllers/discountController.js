const pool = require('../config/db');
const {
  DOMAINS,
  VALID_TYPES,
  VALID_SCOPES,
  VALID_STATUSES,
  isValidDateString,
  normalizeDiscountRow,
  deriveStatus,
  countAffectedProjects,
  buildDiscountPreview,
  round2,
  todayString,
} = require('../utils/discounts');

const cleanText = (value, max = 200) => String(value ?? '').trim().slice(0, max);

const fetchCatalogueProjects = async (db = pool) => {
  const [projects] = await db.execute(
    `SELECT p.id, p.project_code, p.title, p.price, p.original_price,
            p.category_id, p.domain_slug, c.name AS category_name, c.slug AS category_slug
     FROM projects p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1
     ORDER BY p.id ASC`
  );
  return projects;
};

const fetchUsageCounts = async (db = pool) => {
  const [rows] = await db.execute(
    `SELECT discount_id, COUNT(*) AS usage_count
     FROM orders
     WHERE discount_id IS NOT NULL
     GROUP BY discount_id`
  );
  return new Map(rows.map((row) => [Number(row.discount_id), Number(row.usage_count) || 0]));
};

const serializeDiscount = (row, projects = [], usage = new Map()) => {
  const discount = normalizeDiscountRow(row);
  const status = deriveStatus(discount);
  return {
    id: discount.id,
    name: discount.name,
    description: discount.description,
    type: discount.type,
    value: discount.value,
    scope: discount.scope,
    project_ids: discount.project_ids,
    category_ids: discount.category_ids,
    domain_slugs: discount.domain_slugs,
    start_date: discount.start_date,
    end_date: discount.end_date,
    status: discount.status,
    computed_status: status,
    priority: discount.priority,
    affected_count: countAffectedProjects(discount, projects),
    usage_count: usage.get(discount.id) || 0,
    created_at: row.created_at || null,
    updated_at: row.updated_at || null,
  };
};

/** Validate and normalise an admin form payload. Returns { value } or { error }. */
const validatePayload = (body = {}) => {
  const name = cleanText(body.name, 150);
  if (name.length < 2) return { error: 'Enter a discount name of at least 2 characters.' };

  const type = String(body.type || '').trim().toLowerCase();
  if (!VALID_TYPES.includes(type)) return { error: 'Choose percentage or fixed discount.' };

  const value = round2(body.value);
  if (!Number.isFinite(value) || value <= 0) return { error: 'Discount value must be greater than zero.' };
  if (type === 'percentage' && value > 100) return { error: 'Percentage discount cannot exceed 100%.' };

  const start_date = String(body.start_date || '').trim();
  const end_date = String(body.end_date || '').trim();
  if (!isValidDateString(start_date) || !isValidDateString(end_date)) {
    return { error: 'Enter valid start and end dates (YYYY-MM-DD).' };
  }
  if (start_date > end_date) return { error: 'End date must be on or after the start date.' };

  const scope = String(body.scope || '').trim().toLowerCase();
  if (!VALID_SCOPES.includes(scope)) return { error: 'Choose a valid discount scope.' };

  const project_ids = Array.isArray(body.project_ids)
    ? body.project_ids.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];
  const category_ids = Array.isArray(body.category_ids)
    ? body.category_ids.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];
  const domain_slugs = Array.isArray(body.domain_slugs)
    ? body.domain_slugs.map((slug) => String(slug).trim()).filter(Boolean)
    : [];

  if ((scope === 'projects' || scope === 'combined') && project_ids.length === 0) {
    return { error: 'Select at least one project for this scope.' };
  }
  if ((scope === 'categories' || scope === 'combined')
      && category_ids.length === 0 && domain_slugs.length === 0) {
    return { error: 'Select at least one category or domain for this scope.' };
  }

  const status = VALID_STATUSES.includes(body.status) ? body.status : 'active';
  const priority = Number.isFinite(Number(body.priority)) ? Math.trunc(Number(body.priority)) : 0;

  return {
    value: {
      name,
      description: cleanText(body.description, 1000) || null,
      type,
      value,
      scope,
      project_ids: [...new Set(project_ids)],
      category_ids: [...new Set(category_ids)],
      domain_slugs: [...new Set(domain_slugs)],
      start_date,
      end_date,
      status,
      priority: Math.max(-999, Math.min(999, priority)),
    },
  };
};

const findDiscount = async (id, db = pool) => {
  const [rows] = await db.execute('SELECT * FROM discounts WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
};

// @desc    List all discount campaigns with live status and affected counts
// @route   GET /api/admin/discounts
// @access  Private (Admin)
exports.getDiscounts = async (req, res) => {
  try {
    const [rows, projects] = await Promise.all([
      pool.execute('SELECT * FROM discounts ORDER BY id DESC'),
      fetchCatalogueProjects(),
    ]);
    const usage = await fetchUsageCounts();
    const discounts = rows[0].map((row) => serializeDiscount(row, projects, usage));
    const summary = {
      total: discounts.length,
      active: discounts.filter((item) => item.computed_status === 'active').length,
      scheduled: discounts.filter((item) => item.computed_status === 'scheduled').length,
      expired: discounts.filter((item) => item.computed_status === 'expired').length,
      inactive: discounts.filter((item) => item.computed_status === 'inactive').length,
    };
    return res.json({ success: true, discounts, summary });
  } catch (error) {
    console.error('GetDiscounts Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load discount campaigns.' });
  }
};

// @desc    Options for the discount form (projects, categories, domains)
// @route   GET /api/admin/discounts/options
// @access  Private (Admin)
exports.getDiscountOptions = async (req, res) => {
  try {
    const [projects, categories, domains] = await Promise.all([
      fetchCatalogueProjects(),
      pool.execute(
        `SELECT c.id, c.name, c.slug, COUNT(p.id) AS project_count
         FROM categories c
         LEFT JOIN projects p ON p.category_id = c.id AND p.is_active = 1
         WHERE c.is_active = 1
         GROUP BY c.id
         ORDER BY c.display_order ASC, c.name ASC`
      ),
      pool.execute(
        `SELECT domain_slug AS slug, COUNT(*) AS project_count
         FROM projects
         WHERE is_active = 1 AND domain_slug IS NOT NULL AND domain_slug <> ''
         GROUP BY domain_slug`
      ),
    ]);

    const counts = new Map(domains[0].map((row) => [row.slug, Number(row.project_count) || 0]));
    const domainOptions = DOMAINS.map((domain) => ({
      id: domain.id,
      slug: domain.slug,
      name: domain.name,
      short: domain.short,
      project_count: counts.get(domain.slug) || 0,
    })).sort((a, b) => b.project_count - a.project_count || a.name.localeCompare(b.name));

    return res.json({
      success: true,
      options: {
        projects: projects.map((project) => ({
          id: project.id,
          project_code: project.project_code,
          title: project.title,
          category_id: project.category_id,
          domain_slug: project.domain_slug,
          category_name: project.category_name,
          original_price: round2(project.original_price || project.price),
          price: round2(project.price),
        })),
        categories: categories[0].map((category) => ({
          ...category,
          project_count: Number(category.project_count) || 0,
        })),
        domains: domainOptions,
      },
    });
  } catch (error) {
    console.error('GetDiscountOptions Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load discount options.' });
  }
};

// @desc    Preview a draft campaign before saving
// @route   POST /api/admin/discounts/preview
// @access  Private (Admin)
exports.previewDiscount = async (req, res) => {
  try {
    const validated = validatePayload(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });

    const draft = normalizeDiscountRow(validated.value);
    const projects = await fetchCatalogueProjects();
    const today = todayString();

    // Preview always shows the intended saving, even for scheduled/expired
    // drafts, while still reporting their real date-driven status.
    const calculationDraft = {
      ...draft,
      status: 'active',
      start_date: draft.start_date > today ? today : draft.start_date,
      end_date: draft.end_date < today ? today : draft.end_date,
    };
    const preview = buildDiscountPreview(calculationDraft, projects);
    preview.status = deriveStatus(draft);

    return res.json({ success: true, preview });
  } catch (error) {
    console.error('PreviewDiscount Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to preview this discount.' });
  }
};

// @desc    Create a discount campaign
// @route   POST /api/admin/discounts
// @access  Private (Admin)
exports.createDiscount = async (req, res) => {
  try {
    const validated = validatePayload(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const data = validated.value;

    const [result] = await pool.execute(
      `INSERT INTO discounts
       (name, description, type, value, scope, project_ids, category_ids, domain_slugs,
        start_date, end_date, status, priority, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name, data.description, data.type, data.value, data.scope,
        JSON.stringify(data.project_ids), JSON.stringify(data.category_ids), JSON.stringify(data.domain_slugs),
        data.start_date, data.end_date, data.status, data.priority, req.admin?.id || null,
      ]
    );

    const row = await findDiscount(result.insertId);
    const projects = await fetchCatalogueProjects();
    return res.status(201).json({
      success: true,
      message: 'Discount campaign created successfully.',
      discount: serializeDiscount(row, projects),
    });
  } catch (error) {
    console.error('CreateDiscount Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to create this discount.' });
  }
};

// @desc    Update a discount campaign
// @route   PUT /api/admin/discounts/:id
// @access  Private (Admin)
exports.updateDiscount = async (req, res) => {
  try {
    const id = req.params.id;
    const existing = await findDiscount(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Discount campaign not found.' });

    const validated = validatePayload(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const data = validated.value;

    await pool.execute(
      `UPDATE discounts SET
         name = ?, description = ?, type = ?, value = ?, scope = ?,
         project_ids = ?, category_ids = ?, domain_slugs = ?,
         start_date = ?, end_date = ?, status = ?, priority = ?
       WHERE id = ?`,
      [
        data.name, data.description, data.type, data.value, data.scope,
        JSON.stringify(data.project_ids), JSON.stringify(data.category_ids), JSON.stringify(data.domain_slugs),
        data.start_date, data.end_date, data.status, data.priority, id,
      ]
    );

    const row = await findDiscount(id);
    const projects = await fetchCatalogueProjects();
    return res.json({
      success: true,
      message: 'Discount campaign updated successfully.',
      discount: serializeDiscount(row, projects),
    });
  } catch (error) {
    console.error('UpdateDiscount Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update this discount.' });
  }
};

// @desc    Activate or deactivate a campaign without deleting its history
// @route   PATCH /api/admin/discounts/:id/status
// @access  Private (Admin)
exports.setDiscountStatus = async (req, res) => {
  try {
    const id = req.params.id;
    const existing = await findDiscount(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Discount campaign not found.' });

    const next = String(req.body?.status || (existing.status === 'active' ? 'inactive' : 'active')).toLowerCase();
    if (!VALID_STATUSES.includes(next)) {
      return res.status(400).json({ success: false, message: 'Status must be active or inactive.' });
    }

    await pool.execute('UPDATE discounts SET status = ? WHERE id = ?', [next, id]);
    const row = await findDiscount(id);
    const projects = await fetchCatalogueProjects();
    return res.json({
      success: true,
      message: next === 'active' ? 'Discount activated.' : 'Discount deactivated.',
      discount: serializeDiscount(row, projects),
    });
  } catch (error) {
    console.error('SetDiscountStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to change discount status.' });
  }
};

// @desc    Delete a discount campaign (past orders keep their snapshot)
// @route   DELETE /api/admin/discounts/:id
// @access  Private (Admin)
exports.deleteDiscount = async (req, res) => {
  try {
    const id = req.params.id;
    const existing = await findDiscount(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Discount campaign not found.' });

    await pool.execute('DELETE FROM discounts WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Discount campaign deleted.' });
  } catch (error) {
    console.error('DeleteDiscount Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to delete this discount.' });
  }
};
