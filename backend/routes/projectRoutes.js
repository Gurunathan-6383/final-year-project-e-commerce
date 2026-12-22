const express = require('express');
const router = express.Router();
const {
  getAllProjects,
  getFeaturedProjects,
  getCategories,
  getDomains,
  getProjectDetails,
  downloadBasePaper,
  downloadPurchasedProjectFile
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');
const { getTechnologies } = require('../controllers/catalogueController');

router.get('/', getAllProjects);
router.get('/featured', getFeaturedProjects);
router.get('/categories', getCategories);
router.get('/domains', getDomains);
router.get('/:identifier', getProjectDetails);
router.get('/:id/base-paper', downloadBasePaper);
router.get('/:id/download-purchased', protect, downloadPurchasedProjectFile);

module.exports = router;
