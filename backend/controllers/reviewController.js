const pool = require('../config/db');
const { syncProjectRating } = require('../utils/reviewRating');

const REVIEW_FIELDS = `
  r.id, r.user_id, r.project_id, r.rating, r.feedback, r.status,
  r.admin_note, r.reviewed_at, r.created_at, r.updated_at,
  u.name AS student_name, u.email AS student_email,
  p.title AS project_title, p.project_code, p.slug AS project_slug
`;

const parseRating = (value) => {
  const rating = Number(value);
  return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
};

const cleanFeedback = (value) => String(value ?? '').trim().slice(0, 2000);

const findProject = async (identifier) => {
  const [rows] = await pool.execute(
    `SELECT id, title, project_code FROM projects
     WHERE (slug = ? OR project_code = ? OR id = ?) AND is_active = 1`,
    [identifier, identifier, isNaN(identifier) ? 0 : parseInt(identifier, 10)]
  );
  return rows[0] || null;
};

const findOwnReview = async (userId, reviewId, projectId) => {
  const [rows] = await pool.execute(
    `SELECT r.*, p.title AS project_title, p.slug AS project_slug
     FROM reviews r JOIN projects p ON p.id = r.project_id
     WHERE r.user_id = ? AND (r.id = ? OR (r.project_id = ? AND ? IS NOT NULL))
     LIMIT 1`,
    [userId, reviewId || 0, projectId || 0, projectId || null]
  );
  return rows[0] || null;
};

const ratingSummary = (rows) => {
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  rows.forEach((review) => {
    const rating = Number(review.rating);
    if (breakdown[rating] !== undefined) breakdown[rating] += 1;
    sum += rating;
  });
  const total = rows.length;
  return {
    average: total ? Math.round((sum / total) * 10) / 10 : 0,
    total,
    breakdown
  };
};

// ===================================================================
// PUBLIC REVIEWS (approved only — no authentication required)
// ===================================================================

// @desc    Get published reviews + rating summary for a project
// @route   GET /api/reviews/public/:identifier
// @access  Public — ONLY approved reviews are ever selected here
exports.getPublicReviews = async (req, res) => {
  try {
    const project = await findProject(req.params.identifier);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    const [reviews] = await pool.execute(
      `SELECT r.id, r.rating, r.feedback, r.created_at, u.name AS student_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.project_id = ? AND r.status = 'approved'
       ORDER BY r.created_at DESC, r.id DESC`,
      [project.id]
    );

    return res.json({
      success: true,
      project: { id: project.id, title: project.title, project_code: project.project_code },
      summary: ratingSummary(reviews),
      reviews
    });
  } catch (error) {
    console.error('GetPublicReviews Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load project reviews.' });
  }
};

// ===================================================================
// STUDENT REVIEWS (authenticated, purchase-gated)
// ===================================================================

// @desc    Get the signed-in student's own reviews and their moderation status
// @route   GET /api/reviews/my
// @access  Private (student)
exports.getMyReviews = async (req, res) => {
  try {
    const [reviews] = await pool.execute(
      `SELECT ${REVIEW_FIELDS}
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC, r.id DESC`,
      [req.user.id]
    );
    return res.json({ success: true, reviews });
  } catch (error) {
    console.error('GetMyReviews Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your reviews.' });
  }
};

// @desc    Check whether a student can review a project (verified purchase)
// @route   GET /api/reviews/eligibility/:projectId
// @access  Private (student)
exports.getEligibility = async (req, res) => {
  try {
    const project = await findProject(req.params.projectId);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    const [orders] = await pool.execute(
      `SELECT id FROM orders
       WHERE user_id = ? AND project_id = ? AND status = 'verified' LIMIT 1`,
      [req.user.id, project.id]
    );

    const [reviews] = await pool.execute(
      `SELECT id, rating, feedback, status, created_at FROM reviews
       WHERE user_id = ? AND project_id = ? LIMIT 1`,
      [req.user.id, project.id]
    );

    const eligible = orders.length > 0;
    return res.json({
      success: true,
      eligible,
      reviewed: reviews.length > 0,
      review: reviews[0] || null,
      reason: eligible ? null : 'Only students with a verified purchase can review this project.'
    });
  } catch (error) {
    console.error('GetReviewEligibility Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to check review eligibility.' });
  }
};

// @desc    Submit a review for a verified purchase (pending by default)
// @route   POST /api/reviews
// @access  Private (student with a verified order)
exports.submitReview = async (req, res) => {
  try {
    const projectId = parseInt(req.body.projectId ?? req.body.project_id, 10);
    const rating = parseRating(req.body.rating);
    const feedback = cleanFeedback(req.body.feedback);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ success: false, message: 'A valid project is required.' });
    }
    if (!rating) {
      return res.status(400).json({ success: false, message: 'Please select a rating between 1 and 5 stars.' });
    }
    if (feedback.length < 5) {
      return res.status(400).json({ success: false, message: 'Please write at least a few words of feedback (5 characters minimum).' });
    }

    const project = await findProject(projectId);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found or unavailable.' });

    // Identity and purchase verification are both resolved on the server.
    const [orders] = await pool.execute(
      `SELECT id FROM orders
       WHERE user_id = ? AND project_id = ? AND status = 'verified' LIMIT 1`,
      [req.user.id, project.id]
    );
    if (orders.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You can only review projects you have purchased. Your payment must be verified by our admin team first.'
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM reviews WHERE user_id = ? AND project_id = ? LIMIT 1',
      [req.user.id, project.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this project. You can edit your existing review instead.'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO reviews (user_id, project_id, rating, feedback, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [req.user.id, project.id, rating, feedback]
    );

    return res.status(201).json({
      success: true,
      message: 'Thanks for submitting your review!',
      review: { id: result.insertId, projectId: project.id, rating, feedback, status: 'pending' }
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this project. You can edit your existing review instead.'
      });
    }
    console.error('SubmitReview Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to submit your review right now.' });
  }
};

// @desc    Edit your own review (re-submitted for admin approval)
// @route   PUT /api/reviews/:id  (also accepts PUT /api/reviews/project/:projectId)
// @access  Private (owner only)
exports.updateReview = async (req, res) => {
  try {
    const reviewId = parseInt(req.params.id, 10);
    const projectId = parseInt(req.params.projectId, 10);
    const rating = parseRating(req.body.rating);
    const feedback = cleanFeedback(req.body.feedback);

    if (!rating) {
      return res.status(400).json({ success: false, message: 'Please select a rating between 1 and 5 stars.' });
    }
    if (feedback.length < 5) {
      return res.status(400).json({ success: false, message: 'Please write at least a few words of feedback (5 characters minimum).' });
    }

    const review = await findOwnReview(req.user.id, reviewId, projectId);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found or you are not allowed to edit it.' });

    // Content changes always require fresh moderation, including previously
    // approved reviews, so the public never shows an unreviewed edit.
    await pool.execute(
      `UPDATE reviews
       SET rating = ?, feedback = ?, status = 'pending',
           admin_note = NULL, reviewed_by = NULL, reviewed_at = NULL
       WHERE id = ? AND user_id = ?`,
      [rating, feedback, review.id, req.user.id]
    );
    await syncProjectRating(pool, review.project_id);

    return res.json({
      success: true,
      message: 'Your review has been updated and is awaiting admin approval.',
      review: { ...review, rating, feedback, status: 'pending' }
    });
  } catch (error) {
    console.error('UpdateReview Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update your review right now.' });
  }
};

// ===================================================================
// ADMIN REVIEW MODERATION (adminProtect enforced in the routes)
// ===================================================================

// @desc    Get all reviews with counts and optional status / text filtering
// @route   GET /api/admin/reviews?status=&search=
// @access  Private (admin)
exports.getAdminReviews = async (req, res) => {
  try {
    const where = [];
    const params = [];
    const status = String(req.query.status || 'all').toLowerCase();
    if (['pending', 'approved', 'rejected'].includes(status)) {
      where.push('r.status = ?');
      params.push(status);
    }

    const search = String(req.query.search || '').trim();
    if (search) {
      where.push('(u.name LIKE ? OR u.email LIKE ? OR p.title LIKE ? OR p.project_code LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [reviews] = await pool.execute(
      `SELECT ${REVIEW_FIELDS}, a.name AS reviewed_by_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       LEFT JOIN admins a ON r.reviewed_by = a.id
       ${whereSql}
       ORDER BY FIELD(r.status, 'pending', 'approved', 'rejected'), r.created_at DESC, r.id DESC`,
      params
    );

    const [countRows] = await pool.execute(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending,
        SUM(status = 'approved') AS approved,
        SUM(status = 'rejected') AS rejected
      FROM reviews
    `);
    const counts = countRows[0] || {};

    return res.json({
      success: true,
      reviews,
      stats: {
        total: Number(counts.total || 0),
        pending: Number(counts.pending || 0),
        approved: Number(counts.approved || 0),
        rejected: Number(counts.rejected || 0)
      }
    });
  } catch (error) {
    console.error('GetAdminReviews Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load student reviews.' });
  }
};

// @desc    Get one review in full (View Review action)
// @route   GET /api/admin/reviews/:id
// @access  Private (admin)
exports.getAdminReview = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT ${REVIEW_FIELDS}, a.name AS reviewed_by_name,
              u.phone AS student_phone, u.college AS student_college
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       LEFT JOIN admins a ON r.reviewed_by = a.id
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Review not found.' });
    return res.json({ success: true, review: rows[0] });
  } catch (error) {
    console.error('GetAdminReview Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load this review.' });
  }
};

// @desc    Approve or reject a review
// @route   PATCH /api/admin/reviews/:id/status
// @access  Private (admin)
exports.updateReviewStatus = async (req, res) => {
  try {
    const status = String(req.body.status || '').toLowerCase();
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, project_id FROM reviews WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Review not found.' });

    const note = String(req.body.note || '').trim().slice(0, 1000);
    await pool.execute(
      `UPDATE reviews
       SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [status, note || null, req.admin?.id || null, rows[0].id]
    );

    // Recalculate the project's public rating from approved reviews only.
    await syncProjectRating(pool, rows[0].project_id);

    return res.json({
      success: true,
      message: status === 'approved'
        ? 'Review approved. It is now visible on the project page.'
        : 'Review rejected. It will remain hidden from the public website.'
    });
  } catch (error) {
    console.error('UpdateReviewStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update the review status.' });
  }
};

// @desc    Permanently delete a review (admin record management)
// @route   DELETE /api/admin/reviews/:id
// @access  Private (admin)
exports.deleteReview = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, project_id FROM reviews WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Review not found.' });

    await pool.execute('DELETE FROM reviews WHERE id = ?', [rows[0].id]);
    await syncProjectRating(pool, rows[0].project_id);

    return res.json({ success: true, message: 'Review deleted permanently.' });
  } catch (error) {
    console.error('DeleteReview Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to delete the review.' });
  }
};
