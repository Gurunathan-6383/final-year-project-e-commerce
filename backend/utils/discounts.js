/**
 * Single source of truth for discount eligibility and pricing.
 *
 * Project `price` stays as the stored selling price and `original_price`
 * remains the permanent list price. When a campaign is live we compute the
 * payable price from the original price exactly as advertised:
 *
 *   percentage: discount = original_price * value / 100
 *   fixed:      discount = value
 *   final:      max(0, original_price - discount)
 *
 * Discounts are never stacked. If several campaigns match a project, the one
 * saving the student the most is applied; priority breaks equal-value ties.
 */

const { DOMAINS } = require('./domains');

const VALID_TYPES = ['percentage', 'fixed'];
const VALID_SCOPES = ['all', 'projects', 'categories', 'combined'];
const VALID_STATUSES = ['active', 'inactive'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const round2 = (value) => {
  const number = Number(value);
  const rounded = Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : 0;
  return Object.is(rounded, -0) ? 0 : rounded;
};

const toPositiveInt = (value) => {
  const number = parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const todayString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isValidDateString = (value) => {
  if (!DATE_PATTERN.test(String(value || ''))) return false;
  const [year, month, day] = String(value).split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year
    && parsed.getMonth() === month - 1
    && parsed.getDate() === day;
};

// mysql2 returns DATE columns as local-midnight Date objects. Formatting them
// with String().slice(0, 10) produces "Thu Nov 19" instead of "2026-11-19",
// which makes every campaign look scheduled. Always use local date parts.
const formatDateValue = (value) => {
  if (value === undefined || value === null || value === '') return null;
  if (value instanceof Date) return todayString(value);
  return String(value).slice(0, 10);
};

/** Parse JSON arrays, comma-separated text or a single scalar into a clean array. */
const parseList = (value) => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);

  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { parsed = value; }
  }
  if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
  return String(parsed).split(',').map((item) => item.trim()).filter(Boolean);
};

const normalizeDiscountRow = (row = {}) => ({
  ...row,
  id: toPositiveInt(row.id),
  name: String(row.name || '').trim(),
  description: row.description ? String(row.description) : null,
  type: VALID_TYPES.includes(row.type) ? row.type : 'percentage',
  value: Number(row.value) || 0,
  scope: VALID_SCOPES.includes(row.scope) ? row.scope : 'all',
  project_ids: parseList(row.project_ids).map(Number).filter(Number.isFinite),
  category_ids: parseList(row.category_ids).map(Number).filter(Number.isFinite),
  domain_slugs: parseList(row.domain_slugs),
  start_date: formatDateValue(row.start_date),
  end_date: formatDateValue(row.end_date),
  status: VALID_STATUSES.includes(row.status) ? row.status : 'active',
  priority: Number.isFinite(Number(row.priority)) ? Number(row.priority) : 0,
});

/** Date-driven status, independent of the manual active/inactive switch. */
const deriveStatus = (discount, now = new Date()) => {
  const row = normalizeDiscountRow(discount);
  if (row.status === 'inactive') return 'inactive';
  const today = todayString(now);
  if (row.start_date && today < row.start_date) return 'scheduled';
  if (row.end_date && today > row.end_date) return 'expired';
  return 'active';
};
const isCurrentlyActive = (discount, now = new Date()) => deriveStatus(discount, now) === 'active';
/** Does this campaign's scope include the given project? */
const projectMatchesScope = (discount, project = {}) => {
  const row = normalizeDiscountRow(discount);
  if (row.scope === 'all') return true;

  const projectId = toPositiveInt(project.id);
  const categoryId = toPositiveInt(project.category_id);
  const domainSlug = String(project.domain_slug || '').trim().toLowerCase();

  const projectMatch = row.project_ids.includes(projectId);
  const categoryMatch = row.category_ids.includes(categoryId)
    || (!!domainSlug && row.domain_slugs.some((slug) => String(slug).trim().toLowerCase() === domainSlug));

  if (row.scope === 'projects') return projectMatch;
  if (row.scope === 'categories') return categoryMatch;
  // "combined" is a union: everything in the chosen categories/domains plus
  // every explicitly chosen project. This is what the live preview counts.
  if (row.scope === 'combined') return projectMatch || categoryMatch;
  return false;
};

const originalPriceOf = (project = {}) => {
  const original = Number(project.original_price);
  const selling = Number(project.price);
  if (Number.isFinite(original) && original > 0) return round2(original);
  if (Number.isFinite(selling) && selling > 0) return round2(selling);
  return 0;
};

/** Compute one campaign's effect on one project. Returns null when ineligible. */
const calculateForProject = (discount, project = {}, basePrice, now = new Date()) => {
  const row = normalizeDiscountRow(discount);
  if (!isCurrentlyActive(row, now)) return null;
  if (!projectMatchesScope(row, project)) return null;

  const originalPrice = round2(basePrice === undefined ? originalPriceOf(project) : basePrice);
  if (originalPrice <= 0) return null;

  const rawDiscount = row.type === 'fixed'
    ? row.value
    : (originalPrice * row.value) / 100;
  const discountAmount = round2(Math.min(originalPrice, Math.max(0, rawDiscount)));
  const finalPrice = round2(Math.max(0, originalPrice - discountAmount));
  const discountPercent = round2((discountAmount / originalPrice) * 100);

  return {
    discount: row,
    originalPrice,
    discountAmount,
    finalPrice,
    discountPercent,
    savings: discountAmount,
  };
};

/** Pick the single best eligible campaign — discounts are never stacked. */
const resolveBestDiscount = (discounts = [], project = {}, basePrice, now = new Date()) => {
  const candidates = discounts
    .map((discount) => calculateForProject(discount, project, basePrice, now))
    .filter(Boolean);

  candidates.sort((a, b) => (
    b.discountAmount - a.discountAmount
    || b.discount.priority - a.discount.priority
    || b.discount.value - a.discount.value
    || (a.discount.id || 0) - (b.discount.id || 0)
  ));
  return candidates[0] || null;
};

const fetchActiveDiscounts = async (db) => {
  const [rows] = await db.execute(
    `SELECT * FROM discounts
     WHERE status = 'active'
     ORDER BY priority DESC, id ASC`
  );
  return rows.map(normalizeDiscountRow);
};

const serializeAppliedDiscount = (result) => {
  if (!result) return null;
  const row = result.discount;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    type: row.type,
    value: row.value,
    scope: row.scope,
    priority: row.priority,
    start_date: row.start_date,
    end_date: row.end_date,
    amount: result.discountAmount,
    percent: result.discountPercent,
  };
};

/**
 * Attach the live discounted price to public project rows. The stored row is
 * copied so admin/order data is never mutated by display logic.
 */
const attachDiscountsToProjects = (projects = [], discounts = [], now = new Date()) => (
  projects.map((project) => {
    const row = { ...project };
    const base = originalPriceOf(row);
    const best = resolveBestDiscount(discounts, row, base, now);
    const applied = serializeAppliedDiscount(best);

    row.price = best ? best.finalPrice : round2(row.price);
    row.original_price = base || (row.original_price ?? null);
    row.discount = applied;
    row.discount_amount = applied ? applied.amount : 0;
    row.discount_percent = applied ? applied.percent : 0;
    row.discount_name = applied ? applied.name : null;
    return row;
  })
);

const applyDiscountsToProjects = async (projects = [], db, now = new Date()) => {
  if (!Array.isArray(projects) || projects.length === 0) return [];
  const discounts = await fetchActiveDiscounts(db);
  if (discounts.length === 0) return attachDiscountsToProjects(projects, [], now);
  return attachDiscountsToProjects(projects, discounts, now);
};

const countAffectedProjects = (discount, projects = []) => (
  projects.filter((project) => projectMatchesScope(discount, project)).length
);

const buildDiscountPreview = (draft = {}, projects = [], now = new Date()) => {
  const row = normalizeDiscountRow(draft);
  const items = projects
    .filter((project) => projectMatchesScope(row, project))
    .map((project) => {
      const base = originalPriceOf(project);
      const calculated = calculateForProject(row, project, base, now);
      return {
        id: project.id,
        project_code: project.project_code,
        title: project.title,
        original_price: base,
        discount_amount: calculated ? calculated.discountAmount : 0,
        final_price: calculated ? calculated.finalPrice : base,
        discount_percent: calculated ? calculated.discountPercent : 0,
      };
    });

  return {
    status: deriveStatus(row, now),
    affected_count: items.length,
    items,
  };
};

module.exports = {
  DOMAINS,
  VALID_TYPES,
  VALID_SCOPES,
  VALID_STATUSES,
  round2,
  todayString,
  isValidDateString,
  parseList,
  normalizeDiscountRow,
  deriveStatus,
  isCurrentlyActive,
  projectMatchesScope,
  originalPriceOf,
  calculateForProject,
  resolveBestDiscount,
  fetchActiveDiscounts,
  serializeAppliedDiscount,
  attachDiscountsToProjects,
  applyDiscountsToProjects,
  countAffectedProjects,
  buildDiscountPreview,
};
