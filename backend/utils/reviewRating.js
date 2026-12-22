/**
 * Keeps the cached rating summary on the projects table in sync with the only
 * reviews the public is allowed to see: APPROVED ones.
 *
 * Pending and rejected reviews are deliberately excluded from both the average
 * and the count. Every approval / rejection / deletion calls this helper, so a
 * project's rating always reflects its currently published reviews.
 */
const SYNC_SQL = `
  UPDATE projects p
  LEFT JOIN (
    SELECT project_id, AVG(rating) AS avg_rating, COUNT(*) AS total
    FROM reviews
    WHERE status = 'approved'
    GROUP BY project_id
  ) r ON r.project_id = p.id
  SET p.rating = ROUND(r.avg_rating, 1),
      p.reviews_count = COALESCE(r.total, 0)
`;

const syncProjectRating = async (pool, projectId) => {
  if (!projectId) return;
  await pool.execute(`${SYNC_SQL} WHERE p.id = ?`, [projectId]);
};

const syncAllProjectRatings = async (pool) => {
  await pool.execute(SYNC_SQL);
};

module.exports = { syncProjectRating, syncAllProjectRatings };
