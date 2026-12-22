const express = require('express');
const router = express.Router();
const {
  getMyInvoices,
  getMyInvoice,
  viewMyInvoicePdf,
  downloadMyInvoicePdf,
} = require('../controllers/invoiceController');
const { protect } = require('../middleware/authMiddleware');

// Every invoice endpoint requires a valid student token. Ownership is
// enforced inside the controller (the invoice's user_id must match req.user).
router.use(protect);

router.get('/', getMyInvoices);
router.get('/:id', getMyInvoice);
router.get('/:id/view', viewMyInvoicePdf);
router.get('/:id/download', downloadMyInvoicePdf);

module.exports = router;
