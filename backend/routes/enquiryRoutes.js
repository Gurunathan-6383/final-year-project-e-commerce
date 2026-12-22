const express = require('express');
const router = express.Router();
const { submitTrainingEnquiry, submitContactEnquiry } = require('../controllers/enquiryController');

router.post('/training', submitTrainingEnquiry);
router.post('/contact', submitContactEnquiry);

module.exports = router;
