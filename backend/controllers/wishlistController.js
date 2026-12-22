const pool = require('../config/db');
const { applyDiscountsToProjects } = require('../utils/discounts');

// Reuse the same project projection as the public catalogue so saved-project
// cards render with identical images, domains, prices and metadata.
const WISHLIST_PROJECT_FIELDS = `
  p.id, p.project_code, p.title, p.slug, p.category_id, p.domain_slug,
  p.technology, p.ieee_year, p.price, p.original_price,
  p.short_description, p.demo_video_url, p.base_paper_url, p.image_url,
  p.is_featured, c.name AS category_name, c.slug AS category_slug,
  c.icon AS category_icon, w.created_at AS saved_at
`;

const resolveProjectId = (req) => {
  const raw = req.params?.projectId || req.body?.projectId || req.body?.id;
  const projectId = parseInt(raw, 10);
  return Number.isInteger(projectId) && projectId > 0 ? projectId : null;
};

const sendList = async (req, res, status = 200, extra = {}) => {
  const [projects] = await pool.execute(
    `SELECT ${WISHLIST_PROJECT_FIELDS}
     FROM wishlist w
     INNER JOIN projects p ON p.id = w.project_id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC, w.id DESC`,
    [req.user.id]
  );

  const pricedProjects = await applyDiscountsToProjects(projects, pool);

  return res.status(status).json({
    success: true,
    projects: pricedProjects,
    count: pricedProjects.length,
    ...extra
  });
};

// @desc    Get the signed-in student's saved projects
// @route   GET /api/wishlist
// @access  Private (authenticated student only)
exports.getWishlist = async (req, res) => {
  try {
    return await sendList(req, res);
  } catch (error) {
    console.error('GetWishlist Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your wishlist.' });
  }
};

// @desc    Save a project (idempotent — duplicates are ignored)
// @route   POST /api/wishlist/:projectId  (also accepts POST /api/wishlist)
// @access  Private (authenticated student only)
exports.addToWishlist = async (req, res) => {
  try {
    const projectId = resolveProjectId(req);
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'A valid project ID is required.' });
    }

    const [projects] = await pool.execute(
      'SELECT id FROM projects WHERE id = ? AND is_active = 1',
      [projectId]
    );
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found or unavailable.' });
    }

    // Identity always comes from the verified JWT, never from the request body.
    // INSERT IGNORE + UNIQUE(user_id, project_id) prevent duplicate entries.
    const [result] = await pool.execute(
      'INSERT IGNORE INTO wishlist (user_id, project_id) VALUES (?, ?)',
      [req.user.id, projectId]
    );
    const alreadySaved = result.affectedRows === 0;

    return await sendList(req, res, 200, {
      saved: true,
      alreadySaved,
      message: alreadySaved ? 'Project is already in your wishlist.' : 'Project saved to your wishlist.'
    });
  } catch (error) {
    console.error('AddToWishlist Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to save this project right now.' });
  }
};

// @desc    Remove a project from the signed-in student's wishlist
// @route   DELETE /api/wishlist/:projectId
// @access  Private (authenticated student only)
exports.removeFromWishlist = async (req, res) => {
  try {
    const projectId = resolveProjectId(req);
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'A valid project ID is required.' });
    }

    await pool.execute(
      'DELETE FROM wishlist WHERE user_id = ? AND project_id = ?',
      [req.user.id, projectId]
    );

    return await sendList(req, res, 200, {
      saved: false,
      message: 'Project removed from your wishlist.'
    });
  } catch (error) {
    console.error('RemoveFromWishlist Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to remove this project right now.' });
  }
};
