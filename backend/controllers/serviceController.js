const pool = require('../config/db');

// @desc    Get All Services
// @route   GET /api/services
// @access  Public
exports.getAllServices = async (req, res) => {
  try {
    const [services] = await pool.execute(
      'SELECT id, title, slug, tagline, short_description, icon, features, image_url FROM services WHERE is_active = 1 ORDER BY display_order ASC'
    );

    const formattedServices = services.map(srv => {
      let features = [];
      try {
        features = srv.features ? JSON.parse(srv.features) : [];
      } catch (e) {
        features = srv.features ? [srv.features] : [];
      }
      return { ...srv, features };
    });

    return res.json({ success: true, services: formattedServices });
  } catch (error) {
    console.error('GetAllServices Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving services.' });
  }
};

// @desc    Get Service Details by Slug
// @route   GET /api/services/:slug
// @access  Public
exports.getServiceBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM services WHERE slug = ? AND is_active = 1',
      [slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    const service = rows[0];
    try {
      service.features = service.features ? JSON.parse(service.features) : [];
    } catch (e) {
      service.features = service.features ? [service.features] : [];
    }

    return res.json({ success: true, service });
  } catch (error) {
    console.error('GetServiceBySlug Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving service details.' });
  }
};

// @desc    Get All Courses for S3 Academy
// @route   GET /api/services/academy/courses
// @access  Public
exports.getAllCourses = async (req, res) => {
  try {
    const { category, popular } = req.query;
    let whereClauses = ['is_active = 1'];
    const params = [];

    if (category && category !== 'all') {
      whereClauses.push('category = ?');
      params.push(category);
    }

    if (popular === 'true' || popular === '1') {
      whereClauses.push('is_popular = 1');
    }

    const whereSql = `WHERE ${whereClauses.join(' AND ')}`;
    const [courses] = await pool.execute(
      `SELECT id, title, slug, category, duration, mode, fees, short_description, syllabus, prerequisites, career_outcomes, is_popular 
       FROM courses ${whereSql} ORDER BY is_popular DESC, id ASC`,
      params
    );

    const formattedCourses = courses.map(course => {
      let syllabus = [];
      try {
        syllabus = course.syllabus ? JSON.parse(course.syllabus) : [];
      } catch (e) {
        syllabus = course.syllabus ? [course.syllabus] : [];
      }
      return { ...course, syllabus };
    });

    return res.json({ success: true, courses: formattedCourses });
  } catch (error) {
    console.error('GetAllCourses Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving training courses.' });
  }
};

// @desc    Get Testimonials
// @route   GET /api/services/testimonials
// @access  Public
exports.getTestimonials = async (req, res) => {
  try {
    const [testimonials] = await pool.execute(
      'SELECT id, student_name, college, course_or_project, comment, rating, avatar_url FROM testimonials WHERE is_approved = 1 ORDER BY is_featured DESC, id DESC'
    );

    return res.json({ success: true, testimonials });
  } catch (error) {
    console.error('GetTestimonials Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving testimonials.' });
  }
};
