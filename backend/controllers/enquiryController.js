const pool = require('../config/db');

// @desc    Submit S3 Academy Training Enquiry
// @route   POST /api/enquiries/training
// @access  Public
exports.submitTrainingEnquiry = async (req, res) => {
  try {
    const { name, email, phone, college, course_id, course_name, training_type, message } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Name, email and phone number are required.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO training_enquiries (name, email, phone, college, course_id, course_name, training_type, message) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.toLowerCase().trim(),
        phone.trim(),
        college ? college.trim() : null,
        course_id ? parseInt(course_id, 10) : null,
        course_name ? course_name.trim() : null,
        training_type ? training_type.trim() : null,
        message ? message.trim() : null
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Thank you for your enquiry! Our S3 Academy counselor will call you within 24 hours to guide you.',
      enquiryId: result.insertId
    });
  } catch (error) {
    console.error('TrainingEnquiry Error:', error);
    return res.status(500).json({ success: false, message: 'Server error submitting training enquiry.' });
  }
};

// @desc    Submit Contact Us Enquiry
// @route   POST /api/enquiries/contact
// @access  Public
exports.submitContactEnquiry = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !phone || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, phone, and message are required.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO contact_enquiries (name, email, phone, subject, message) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.toLowerCase().trim(),
        phone.trim(),
        subject ? subject.trim() : 'General Enquiry',
        message.trim()
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Your message has been received! Our support team will get in touch with you shortly.',
      enquiryId: result.insertId
    });
  } catch (error) {
    console.error('ContactEnquiry Error:', error);
    return res.status(500).json({ success: false, message: 'Server error submitting contact message.' });
  }
};
