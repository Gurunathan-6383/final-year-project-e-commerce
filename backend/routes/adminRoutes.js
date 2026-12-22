const express = require('express');
const router = express.Router();
const {
  adminLogin,
  getDashboardStats,
  getAdminProjects,
  getAdminProject,
  createProject,
  updateProject,
  deleteProject,
  restoreProject,
  setProjectStatus,
  deleteProjectFile,
  getAdminOrders,
  verifyOrderPayment,
  rejectOrderPayment,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAdminStudents,
  getAdminEnquiries,
  updateEnquiryStatus,
  updateSiteSettings
} = require('../controllers/adminController');
const {
  getAdminReviews,
  getAdminReview,
  updateReviewStatus,
  deleteReview
} = require('../controllers/reviewController');
const {
  getAdminInvoices,
  getAdminInvoice,
  viewAdminInvoicePdf,
  downloadAdminInvoicePdf,
  ensureOrderInvoice,
  getInvoiceSettings,
  putInvoiceSettings,
  uploadInvoiceLogo,
} = require('../controllers/invoiceController');
const {
  getDiscounts,
  getDiscountOptions,
  previewDiscount,
  createDiscount,
  updateDiscount,
  setDiscountStatus,
  deleteDiscount,
} = require('../controllers/discountController');
const {
  getAnnouncementSettings,
  putAnnouncementSettings,
  resetAnnouncementSettings,
  getAnnouncementDefaults,
} = require('../controllers/announcementController');
const {
  adminListConversations,
  adminUnreadCount,
  adminGetConversation,
  adminSendMessage,
  adminSendAttachment,
  adminSetStatus,
  adminGetAttachment,
} = require('../controllers/supportController');
const { adminProtect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { uploadSupportAttachment } = require('../middleware/supportUploadMiddleware');

const projectUpload = upload.fields([
  { name: 'base_paper', maxCount: 1 },
  { name: 'card_image', maxCount: 1 },
  { name: 'video_file', maxCount: 1 },
  { name: 'screenshots', maxCount: 12 },
  // Private files delivered only to students with a verified purchase.
  { name: 'source_code', maxCount: 1 },
  { name: 'source_files', maxCount: 30 }
]);

// Public admin login
router.post('/login', adminLogin);

// Protected Admin Routes
router.use(adminProtect);

router.get('/dashboard', getDashboardStats);

// Discount campaigns (admin-only: router is behind adminProtect above)
router.get('/discounts', getDiscounts);
router.get('/discounts/options', getDiscountOptions);
router.post('/discounts/preview', previewDiscount);
router.post('/discounts', createDiscount);
router.put('/discounts/:id', updateDiscount);
router.patch('/discounts/:id/status', setDiscountStatus);
router.delete('/discounts/:id', deleteDiscount);

// Announcement bar (admin-only: router is behind adminProtect above)
router.get('/announcement-settings', getAnnouncementSettings);
router.put('/announcement-settings', putAnnouncementSettings);
router.post('/announcement-settings/reset', resetAnnouncementSettings);
router.get('/announcement-settings/defaults', getAnnouncementDefaults);

// Projects
router.get('/projects', getAdminProjects);
router.get('/projects/:id', getAdminProject);
router.post('/projects', projectUpload, createProject);
router.put('/projects/:id', projectUpload, updateProject);
router.patch('/projects/:id/status', setProjectStatus);
router.post('/projects/:id/restore', restoreProject);
router.delete('/projects/:id/files/:fileId', deleteProjectFile);
router.delete('/projects/:id', deleteProject);

// Orders & Verification
router.get('/orders', getAdminOrders);
router.post('/orders/:orderId/verify', verifyOrderPayment);
router.post('/orders/:orderId/reject', rejectOrderPayment);

// Invoices (one per verified order, generated automatically on verification)
router.get('/invoices', getAdminInvoices);
router.get('/invoices/:id', getAdminInvoice);
router.get('/invoices/:id/view', viewAdminInvoicePdf);
router.get('/invoices/:id/download', downloadAdminInvoicePdf);
// Safe to call repeatedly: returns the existing invoice instead of duplicating.
router.post('/orders/:orderId/invoice', ensureOrderInvoice);

// Invoice / company configuration and logo upload
router.get('/invoice-settings', getInvoiceSettings);
router.put('/invoice-settings', putInvoiceSettings);
router.post('/invoice-settings/logo', upload.single('invoice_logo'), uploadInvoiceLogo);

// Categories
router.get('/categories', getAdminCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Students
router.get('/students', getAdminStudents);

// Customer support conversations (already behind adminProtect above)
router.get('/support/unread-count', adminUnreadCount);
router.get('/support/conversations', adminListConversations);
router.get('/support/conversations/:id', adminGetConversation);
router.post('/support/conversations/:id/messages', adminSendMessage);
router.post('/support/conversations/:id/attachments', uploadSupportAttachment, adminSendAttachment);
router.patch('/support/conversations/:id/status', adminSetStatus);
router.get('/support/attachments/:messageId', adminGetAttachment);

// Student reviews & approval workflow (already behind adminProtect above)
router.get('/reviews', getAdminReviews);
router.get('/reviews/:id', getAdminReview);
router.patch('/reviews/:id/status', updateReviewStatus);
router.delete('/reviews/:id', deleteReview);

// Enquiries
router.get('/enquiries', getAdminEnquiries);
router.put('/enquiries/:type/:id', updateEnquiryStatus);

// Settings
router.put('/settings', updateSiteSettings);

module.exports = router;
