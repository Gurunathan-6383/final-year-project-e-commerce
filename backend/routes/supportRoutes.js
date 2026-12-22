const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { uploadSupportAttachment } = require('../middleware/supportUploadMiddleware');
const {
  openConversation,
  listMyConversations,
  getMyMessages,
  sendMyMessage,
  sendMyAttachment,
  markMyMessagesRead,
  getMyAttachment,
} = require('../controllers/supportController');

// Every route below requires a signed-in student. Purchase ownership of the
// specific project is verified again inside each controller action.
router.use(protect);

router.post('/conversations', openConversation);
router.get('/conversations', listMyConversations);
router.get('/conversations/:id/messages', getMyMessages);
router.post('/conversations/:id/messages', sendMyMessage);
router.post('/conversations/:id/attachments', uploadSupportAttachment, sendMyAttachment);
router.post('/conversations/:id/read', markMyMessagesRead);
router.get('/attachments/:messageId', getMyAttachment);

module.exports = router;
