const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getPublicReviews,
  getMyReviews,
  getEligibility,
  submitReview,
  updateReview,
} = require('../controllers/reviewController');

// Public — deliberately unauthenticated and hard-coded to approved reviews in
// the controller, so pending / rejected feedback can never leak publicly.
router.get('/public/:identifier', getPublicReviews);

// Everything below requires a verified student token.
router.use(protect);

router.get('/my', getMyReviews);
router.get('/eligibility/:projectId', getEligibility);
router.post('/', submitReview);
router.put('/project/:projectId', updateReview);
router.put('/:id', updateReview);

module.exports = router;
