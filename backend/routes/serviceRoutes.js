const express = require('express');
const router = express.Router();
const {
  getAllServices,
  getServiceBySlug,
  getAllCourses,
  getTestimonials
} = require('../controllers/serviceController');

router.get('/', getAllServices);
router.get('/academy/courses', getAllCourses);
router.get('/testimonials', getTestimonials);
router.get('/:slug', getServiceBySlug);

module.exports = router;
