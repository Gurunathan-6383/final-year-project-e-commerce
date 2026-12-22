const express = require('express');
const router = express.Router();
const { checkoutOrder, getMyOrders, getOrderDetails } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Every order operation requires a verified student token. Identity and price
// are resolved on the server; the browser cannot supply either.
router.post('/checkout', protect, upload.single('screenshot'), checkoutOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/:orderRef', protect, getOrderDetails);

module.exports = router;
