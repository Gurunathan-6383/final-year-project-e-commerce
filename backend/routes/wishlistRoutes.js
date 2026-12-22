const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require('../controllers/wishlistController');

// Wishlist entries are always scoped to the verified student token. No route
// accepts a user id from the browser, so one student can never read or change
// another student's saved projects.
router.use(protect);

router.get('/', getWishlist);
router.post('/', addToWishlist);
router.post('/:projectId', addToWishlist);
router.delete('/:projectId', removeFromWishlist);

module.exports = router;
