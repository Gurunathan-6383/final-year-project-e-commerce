const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { SUPPORT_DIR } = require('../middleware/supportUploadMiddleware');

// Shown once, when a student opens support for a purchased project for the very
// first time. Stored as a system message so it is part of the permanent history.
const WELCOME_MESSAGE = 'Need help with your project? If you have any issues, doubts, installation problems, or errors while running your project, send us a message or screenshot here. Our support team will assist you as soon as possible.';

const MAX_CONTENT_LENGTH = 5000;

const ACCESS_DENIED = 'Access Denied: You do not have access to this support conversation.';

const parseId = (value) => {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

// Only bare filenames written by our own multer storage are accepted. Nothing
// user-controlled is ever joined directly onto a filesystem path.
const resolveSupportFile = (storedName) => {
  if (!storedName || !/^[a-zA-Z0-9_.-]+$/.test(String(storedName))) return null;
  if (String(storedName).includes('..')) return null;
  const absolute = path.resolve(SUPPORT_DIR, String(storedName));
  if (!absolute.startsWith(`${SUPPORT_DIR}${path.sep}`)) return null;
  return absolute;
};

const serializeMessage = (row, attachmentBase = '/api/support') => ({
  id: row.id,
  conversationId: row.conversation_id,
  senderId: row.sender_id ?? null,
  senderRole: row.sender_role,
  messageType: row.message_type,
  content: row.content ?? '',
  attachment: row.attachment_path
    ? {
        name: row.attachment_name || 'attachment',
        mime: row.attachment_mime || 'application/octet-stream',
        size: Number(row.attachment_size) || 0,
        url: `${attachmentBase}/attachments/${row.id}`,
      }
    : null,
  isRead: Boolean(row.is_read),
  createdAt: row.created_at,
});

const serializeConversation = (row) => ({
  id: row.id,
  studentId: row.student_id,
  studentName: row.student_name || '',
  studentEmail: row.student_email || '',
  projectId: row.project_id,
  projectTitle: row.project_title || '',
  projectCode: row.project_code || '',
  orderId: row.order_id,
  orderNumber: row.order_number || '',
  status: row.status,
  unreadCount: Number(row.unread_count) || 0,
  lastMessageAt: row.last_message_at,
  createdAt: row.created_at,
  lastMessage: {
    content: row.last_message || '',
    messageType: row.last_message_type || 'text',
    senderRole: row.last_sender_role || '',
    attachmentName: row.last_attachment_name || '',
  },
});

/**
 * The single source of truth for "has this student purchased this project?".
 * Mirrors the existing verified-download / verified-review rule exactly.
 */
const findVerifiedOrder = async (userId, projectId) => {
  const [rows] = await pool.execute(
    `SELECT o.id, o.order_number
     FROM orders o
     WHERE o.user_id = ? AND o.project_id = ? AND o.status = 'verified'
     ORDER BY o.id DESC
     LIMIT 1`,
    [userId, projectId]
  );
  return rows[0] || null;
};

const findStudentConversation = async (conversationId, studentId) => {
  const [rows] = await pool.execute(
    `SELECT c.*, p.title AS project_title, p.project_code, o.order_number
     FROM support_conversations c
     JOIN projects p ON c.project_id = p.id
     LEFT JOIN orders o ON c.order_id = o.id
     WHERE c.id = ? AND c.student_id = ?
     LIMIT 1`,
    [conversationId, studentId]
  );
  return rows[0] || null;
};

const findAnyConversation = async (conversationId) => {
  const [rows] = await pool.execute(
    `SELECT c.*, u.name AS student_name, u.email AS student_email,
            p.title AS project_title, p.project_code, o.order_number
     FROM support_conversations c
     JOIN users u ON c.student_id = u.id
     JOIN projects p ON c.project_id = p.id
     LEFT JOIN orders o ON c.order_id = o.id
     WHERE c.id = ?
     LIMIT 1`,
    [conversationId]
  );
  return rows[0] || null;
};

const fetchMessages = async (conversationId) => {
  const [rows] = await pool.execute(
    `SELECT * FROM support_messages WHERE conversation_id = ? ORDER BY id ASC`,
    [conversationId]
  );
  return rows;
};

const markRead = async (conversationId, senderRole) => {
  await pool.execute(
    `UPDATE support_messages
     SET is_read = 1, read_at = NOW()
     WHERE conversation_id = ? AND sender_role = ? AND is_read = 0`,
    [conversationId, senderRole]
  );
};

const touchConversation = async (conversationId) => {
  await pool.execute('UPDATE support_conversations SET last_message_at = NOW() WHERE id = ?', [conversationId]);
};

const insertMessage = async ({ conversationId, senderId, senderRole, messageType, content, file }) => {
  const [result] = await pool.execute(
    `INSERT INTO support_messages
       (conversation_id, sender_id, sender_role, message_type, content,
        attachment_name, attachment_path, attachment_mime, attachment_size, is_read)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      conversationId,
      senderId ?? null,
      senderRole,
      messageType,
      content || null,
      file?.originalname ? path.basename(file.originalname).slice(0, 255) : null,
      file?.filename || null,
      file?.mimetype ? String(file.mimetype).slice(0, 150) : null,
      file?.size ? Number(file.size) : null,
      // System notices never appear in anyone's unread count.
      senderRole === 'system' ? 1 : 0,
    ]
  );
  await touchConversation(conversationId);
  return result.insertId;
};

const buildAttachmentResponse = async (req, res, messageId, isAuthorized) => {
  const [rows] = await pool.execute(
    `SELECT m.*, c.student_id, c.id AS conversation_id
     FROM support_messages m
     JOIN support_conversations c ON m.conversation_id = c.id
     WHERE m.id = ? AND m.attachment_path IS NOT NULL
     LIMIT 1`,
    [messageId]
  );

  if (rows.length === 0 || !isAuthorized(rows[0])) {
    return res.status(404).json({ success: false, message: 'Attachment not found.' });
  }

  const message = rows[0];
  const absolute = resolveSupportFile(message.attachment_path);
  if (!absolute || !fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
    return res.status(404).json({ success: false, message: 'This attachment is no longer available.' });
  }

  const mime = String(message.attachment_mime || 'application/octet-stream');
  const isImage = mime.startsWith('image/');
  const safeName = path.basename(message.attachment_name || 'attachment')
    .replace(/["\r\n]/g, '_')
    .replace(/[^a-zA-Z0-9._ -]/g, '_') || 'attachment';

  res.status(200);
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Disposition', `${isImage ? 'inline' : 'attachment'}; filename="${safeName}"`);
  res.setHeader('Content-Length', fs.statSync(absolute).size);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  const stream = fs.createReadStream(absolute);
  stream.on('error', (error) => {
    console.error('Support attachment stream error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Unable to read this attachment.' });
    }
    return res.destroy(error);
  });
  return stream.pipe(res);
};

// ---------------------------------------------------------------------------
// STUDENT API
// ---------------------------------------------------------------------------

// @desc    Open (or resume) the support chat for one purchased project
// @route   POST /api/support/conversations
// @access  Private (verified purchaser only)
exports.openConversation = async (req, res) => {
  try {
    const projectId = parseId(req.body?.projectId);
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'A valid project is required.' });
    }

    const order = await findVerifiedOrder(req.user.id, projectId);
    if (!order) {
      return res.status(403).json({
        success: false,
        message: 'Support is available only for projects you have purchased and whose payment has been verified.',
      });
    }

    let conversation = await findStudentConversationByProject(req.user.id, projectId);

    if (!conversation) {
      try {
        const [result] = await pool.execute(
          `INSERT INTO support_conversations (student_id, project_id, order_id, status, last_message_at)
           VALUES (?, ?, ?, 'active', NOW())`,
          [req.user.id, projectId, order.id]
        );
        conversation = await findStudentConversation(result.insertId, req.user.id);

        // The welcome message is inserted once, server-side, so it cannot be
        // faked or skipped by the client and survives every later reopen.
        await insertMessage({
          conversationId: conversation.id,
          senderId: null,
          senderRole: 'system',
          messageType: 'text',
          content: WELCOME_MESSAGE,
        });
      } catch (error) {
        // Another request created it first — fetch the winner instead of failing.
        if (error.code !== 'ER_DUP_ENTRY') throw error;
        conversation = await findStudentConversationByProject(req.user.id, projectId);
      }
    }

    await markRead(conversation.id, 'admin');
    const messages = await fetchMessages(conversation.id);

    return res.json({
      success: true,
      conversation: serializeConversation(conversation),
      messages: messages.map((message) => serializeMessage(message)),
    });
  } catch (error) {
    console.error('Support openConversation Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to open the support conversation.' });
  }
};

const findStudentConversationByProject = async (studentId, projectId) => {
  const [rows] = await pool.execute(
    `SELECT c.*, p.title AS project_title, p.project_code, o.order_number
     FROM support_conversations c
     JOIN projects p ON c.project_id = p.id
     LEFT JOIN orders o ON c.order_id = o.id
     WHERE c.student_id = ? AND c.project_id = ?
     LIMIT 1`,
    [studentId, projectId]
  );
  return rows[0] || null;
};

// @desc    List the student's own support conversations
// @route   GET /api/support/conversations
// @access  Private (student)
exports.listMyConversations = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT c.*, p.title AS project_title, p.project_code, o.order_number,
              (SELECT COUNT(*) FROM support_messages m
               WHERE m.conversation_id = c.id AND m.sender_role = 'admin' AND m.is_read = 0) AS unread_count,
              (SELECT m.content FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
              (SELECT m.message_type FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message_type,
              (SELECT m.sender_role FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_sender_role,
              (SELECT m.attachment_name FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_attachment_name
       FROM support_conversations c
       JOIN projects p ON c.project_id = p.id
       LEFT JOIN orders o ON c.order_id = o.id
       WHERE c.student_id = ?
       ORDER BY c.last_message_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, conversations: rows.map(serializeConversation) });
  } catch (error) {
    console.error('Support listMyConversations Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your support conversations.' });
  }
};

// @desc    Full history of one owned conversation
// @route   GET /api/support/conversations/:id/messages
// @access  Private (owner only)
exports.getMyMessages = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findStudentConversation(conversationId, req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: ACCESS_DENIED });

    await markRead(conversation.id, 'admin');
    const messages = await fetchMessages(conversation.id);
    return res.json({
      success: true,
      conversation: serializeConversation(conversation),
      messages: messages.map((message) => serializeMessage(message)),
    });
  } catch (error) {
    console.error('Support getMyMessages Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load messages.' });
  }
};

// @desc    Send a text message as a student
// @route   POST /api/support/conversations/:id/messages
// @access  Private (owner + verified purchaser only)
exports.sendMyMessage = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findStudentConversation(conversationId, req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: ACCESS_DENIED });

    // Purchase ownership is re-verified on every write, not just when opening.
    const order = await findVerifiedOrder(req.user.id, conversation.project_id);
    if (!order) {
      return res.status(403).json({ success: false, message: 'Support access is no longer available for this project.' });
    }

    const content = cleanText(req.body?.content);
    if (!content) return res.status(400).json({ success: false, message: 'Please type a message.' });
    if (content.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({ success: false, message: `Messages must be ${MAX_CONTENT_LENGTH} characters or fewer.` });
    }

    const messageId = await insertMessage({
      conversationId,
      senderId: req.user.id,
      senderRole: 'student',
      messageType: 'text',
      content,
    });
    // A student reply reopens a conversation the admin had resolved.
    await pool.execute("UPDATE support_conversations SET status = 'active' WHERE id = ?", [conversationId]);

    const [rows] = await pool.execute('SELECT * FROM support_messages WHERE id = ?', [messageId]);
    return res.status(201).json({ success: true, message: serializeMessage(rows[0]) });
  } catch (error) {
    console.error('Support sendMyMessage Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to send your message.' });
  }
};

// @desc    Send an image / screenshot / file attachment as a student
// @route   POST /api/support/conversations/:id/attachments
// @access  Private (owner + verified purchaser only)
exports.sendMyAttachment = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findStudentConversation(conversationId, req.user.id);
    if (!conversation) {
      if (req.file?.filename) fs.unlinkSync(path.join(SUPPORT_DIR, req.file.filename));
      return res.status(404).json({ success: false, message: ACCESS_DENIED });
    }

    const order = await findVerifiedOrder(req.user.id, conversation.project_id);
    if (!order || !req.file) {
      if (req.file?.filename) fs.unlinkSync(path.join(SUPPORT_DIR, req.file.filename));
      return res.status(403).json({ success: false, message: req.file ? 'Support access is no longer available for this project.' : 'Please choose a file to send.' });
    }

    const caption = cleanText(req.body?.content).slice(0, MAX_CONTENT_LENGTH);
    const isImage = req.file.mimetype?.startsWith('image/');
    const messageId = await insertMessage({
      conversationId,
      senderId: req.user.id,
      senderRole: 'student',
      messageType: isImage ? 'image' : 'file',
      content: caption,
      file: req.file,
    });
    await pool.execute("UPDATE support_conversations SET status = 'active' WHERE id = ?", [conversationId]);

    const [rows] = await pool.execute('SELECT * FROM support_messages WHERE id = ?', [messageId]);
    return res.status(201).json({ success: true, message: serializeMessage(rows[0]) });
  } catch (error) {
    console.error('Support sendMyAttachment Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to send your attachment.' });
  }
};

// @desc    Mark admin messages as read
// @route   POST /api/support/conversations/:id/read
// @access  Private (owner only)
exports.markMyMessagesRead = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findStudentConversation(conversationId, req.user.id);
    if (!conversation) return res.status(404).json({ success: false, message: ACCESS_DENIED });

    await markRead(conversation.id, 'admin');
    return res.json({ success: true });
  } catch (error) {
    console.error('Support markMyMessagesRead Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update read status.' });
  }
};

// @desc    Stream an attachment from an owned conversation
// @route   GET /api/support/attachments/:messageId
// @access  Private (owner only)
exports.getMyAttachment = async (req, res) => {
  try {
    const messageId = parseId(req.params.messageId);
    if (!messageId) return res.status(404).json({ success: false, message: 'Attachment not found.' });
    return await buildAttachmentResponse(
      req,
      res,
      messageId,
      (row) => row.student_id === req.user.id
    );
  } catch (error) {
    console.error('Support getMyAttachment Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to open this attachment.' });
  }
};

// ---------------------------------------------------------------------------
// ADMIN API
// ---------------------------------------------------------------------------

// @desc    All support conversations with search / status filters
// @route   GET /api/admin/support/conversations
// @access  Private (admin)
exports.adminListConversations = async (req, res) => {
  try {
    const search = cleanText(req.query.search);
    const status = cleanText(req.query.status) || 'all';
    const where = [];
    const params = [];

    if (search) {
      const like = `%${search}%`;
      where.push('(u.name LIKE ? OR u.email LIKE ? OR p.title LIKE ? OR p.project_code LIKE ?)');
      params.push(like, like, like, like);
    }
    if (status === 'active' || status === 'resolved') {
      where.push('c.status = ?');
      params.push(status);
    }

    const having = status === 'unread' ? 'HAVING unread_count > 0' : '';
    const [rows] = await pool.execute(
      `SELECT c.*, u.name AS student_name, u.email AS student_email,
              p.title AS project_title, p.project_code, o.order_number,
              (SELECT COUNT(*) FROM support_messages m
               WHERE m.conversation_id = c.id AND m.sender_role = 'student' AND m.is_read = 0) AS unread_count,
              (SELECT m.content FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
              (SELECT m.message_type FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message_type,
              (SELECT m.sender_role FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_sender_role,
              (SELECT m.attachment_name FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_attachment_name
       FROM support_conversations c
       JOIN users u ON c.student_id = u.id
       JOIN projects p ON c.project_id = p.id
       LEFT JOIN orders o ON c.order_id = o.id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ${having}
       ORDER BY c.last_message_at DESC`,
      params
    );

    return res.json({ success: true, conversations: rows.map(serializeConversation) });
  } catch (error) {
    console.error('Support adminListConversations Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load support conversations.' });
  }
};

// @desc    Unread conversation count for the admin navigation badge
// @route   GET /api/admin/support/unread-count
// @access  Private (admin)
exports.adminUnreadCount = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT COUNT(DISTINCT c.id) AS count
       FROM support_conversations c
       JOIN support_messages m ON m.conversation_id = c.id
       WHERE m.sender_role = 'student' AND m.is_read = 0`
    );
    return res.json({ success: true, count: Number(rows[0]?.count) || 0 });
  } catch (error) {
    console.error('Support adminUnreadCount Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load unread count.' });
  }
};

// @desc    Full conversation history for the admin, marks student messages read
// @route   GET /api/admin/support/conversations/:id
// @access  Private (admin)
exports.adminGetConversation = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findAnyConversation(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    await markRead(conversation.id, 'student');
    const messages = await fetchMessages(conversation.id);
    return res.json({
      success: true,
      conversation: serializeConversation(conversation),
      messages: messages.map((message) => serializeMessage(message, '/api/admin/support')),
    });
  } catch (error) {
    console.error('Support adminGetConversation Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load this conversation.' });
  }
};

// @desc    Admin text reply
// @route   POST /api/admin/support/conversations/:id/messages
// @access  Private (admin)
exports.adminSendMessage = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findAnyConversation(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const content = cleanText(req.body?.content);
    if (!content) return res.status(400).json({ success: false, message: 'Please type a reply.' });
    if (content.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({ success: false, message: `Replies must be ${MAX_CONTENT_LENGTH} characters or fewer.` });
    }

    const messageId = await insertMessage({
      conversationId,
      senderId: req.admin.id,
      senderRole: 'admin',
      messageType: 'text',
      content,
    });

    const [rows] = await pool.execute('SELECT * FROM support_messages WHERE id = ?', [messageId]);
    return res.status(201).json({ success: true, message: serializeMessage(rows[0], '/api/admin/support') });
  } catch (error) {
    console.error('Support adminSendMessage Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to send your reply.' });
  }
};

// @desc    Admin image / file reply
// @route   POST /api/admin/support/conversations/:id/attachments
// @access  Private (admin)
exports.adminSendAttachment = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findAnyConversation(conversationId);
    if (!conversation || !req.file) {
      if (req.file?.filename) fs.unlinkSync(path.join(SUPPORT_DIR, req.file.filename));
      return res.status(400).json({ success: false, message: conversation ? 'Please choose a file to send.' : 'Conversation not found.' });
    }

    const caption = cleanText(req.body?.content).slice(0, MAX_CONTENT_LENGTH);
    const isImage = req.file.mimetype?.startsWith('image/');
    const messageId = await insertMessage({
      conversationId,
      senderId: req.admin.id,
      senderRole: 'admin',
      messageType: isImage ? 'image' : 'file',
      content: caption,
      file: req.file,
    });

    const [rows] = await pool.execute('SELECT * FROM support_messages WHERE id = ?', [messageId]);
    return res.status(201).json({ success: true, message: serializeMessage(rows[0], '/api/admin/support') });
  } catch (error) {
    console.error('Support adminSendAttachment Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to send your attachment.' });
  }
};

// @desc    Resolve or reopen a conversation
// @route   PATCH /api/admin/support/conversations/:id/status
// @access  Private (admin)
exports.adminSetStatus = async (req, res) => {
  try {
    const conversationId = parseId(req.params.id);
    const conversation = conversationId && await findAnyConversation(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const status = cleanText(req.body?.status);
    if (!['active', 'resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or resolved.' });
    }

    await pool.execute('UPDATE support_conversations SET status = ? WHERE id = ?', [status, conversationId]);
    return res.json({ success: true, status });
  } catch (error) {
    console.error('Support adminSetStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to update the conversation status.' });
  }
};

// @desc    Stream any support attachment (admin)
// @route   GET /api/admin/support/attachments/:messageId
// @access  Private (admin)
exports.adminGetAttachment = async (req, res) => {
  try {
    const messageId = parseId(req.params.messageId);
    if (!messageId) return res.status(404).json({ success: false, message: 'Attachment not found.' });
    return await buildAttachmentResponse(req, res, messageId, () => true);
  } catch (error) {
    console.error('Support adminGetAttachment Error:', error);
    return res.status(500).json({ success: false, message: 'Unable to open this attachment.' });
  }
};

module.exports.WELCOME_MESSAGE = WELCOME_MESSAGE;
