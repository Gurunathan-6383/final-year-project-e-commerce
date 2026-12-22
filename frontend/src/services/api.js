import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach student or admin token automatically
api.interceptors.request.use((config) => {
  // If the request is targeted to admin routes, prioritize admin token
  if (config.url?.startsWith('/admin')) {
    const adminToken = localStorage.getItem('s3_admin_token');
    if (adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
      return config;
    }
  }

  // Otherwise use user token if available
  const userToken = localStorage.getItem('s3_user_token');
  if (userToken) {
    config.headers.Authorization = `Bearer ${userToken}`;
  }
  return config;
}, (error) => Promise.reject(error));

const TOKEN_STORAGE_KEYS = {
  student: 's3_user_token',
  admin: 's3_admin_token',
};

// Invoice/PDF endpoints are private. A plain <a href> or new tab cannot send
// the Authorization header, so all file access goes through an authenticated
// fetch. Callers choose which token to attach with `tokenKey`.
const authHeaderFor = (tokenKey = 'student') => {
  const storageKey = TOKEN_STORAGE_KEYS[tokenKey] || tokenKey;
  const token = localStorage.getItem(storageKey);
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const checkFileResponse = async (response, fallbackMessage) => {
  const contentType = response.headers.get('Content-Type') || '';
  if (!response.ok || contentType.includes('application/json')) {
    let message = fallbackMessage;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // Response was not JSON; keep the generic message.
    }
    throw new Error(message);
  }
  return contentType;
};

/**
 * Fetch a file (optionally auth-protected) and trigger a real browser download.
 * JSON error bodies are surfaced as errors instead of being saved as a file,
 * and the filename comes from the server's Content-Disposition header.
 */
export const downloadFile = async (url, fallbackName, tokenKey = 'student') => {
  const response = await fetch(url, { headers: authHeaderFor(tokenKey) });
  await checkFileResponse(response, `Download failed (${response.status || 'unknown'}).`);

  const disposition = response.headers.get('Content-Disposition') || '';
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plain = disposition.match(/filename="?([^";]+)"?/i);
  let fileName = encoded ? decodeURIComponent(encoded[1]) : (plain ? plain[1] : fallbackName);
  fileName = String(fileName).trim().replace(/[/\\]/g, '-') || fallbackName;

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

/**
 * Open a backend-generated PDF in a new tab for preview.
 * The tab is opened synchronously (before the await) so popup blockers do not
 * reject it, then navigated to a blob URL created from the authenticated fetch.
 */
export const previewPdf = async (url, tokenKey = 'student') => {
  const newWindow = window.open('', '_blank');
  try {
    const response = await fetch(url, { headers: authHeaderFor(tokenKey) });
    await checkFileResponse(response, `Unable to open the PDF (${response.status || 'unknown'}).`);
    const blob = await response.blob();
    if (!newWindow) {
      // Popup was blocked: fall back to a normal authenticated download.
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = 'invoice.pdf';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      return null;
    }
    const objectUrl = URL.createObjectURL(blob);
    newWindow.location.href = objectUrl;
    // Keep the blob alive long enough for the new tab to finish rendering.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    return newWindow;
  } catch (error) {
    if (newWindow) {
      newWindow.document.body.textContent = error.message || 'Unable to open the invoice.';
    }
    throw error;
  }
};

/** Fetch a private file as a blob URL (used for chat image thumbnails). */
export const fetchAuthBlobUrl = async (url, tokenKey = 'student') => {
  const response = await fetch(url, { headers: authHeaderFor(tokenKey) });
  await checkFileResponse(response, 'Unable to load attachment.');
  return URL.createObjectURL(await response.blob());
};

/**
 * Open a private chat attachment in a new tab. Support files are served by an
 * authenticated endpoint, so a plain <a href> cannot be used — the Bearer token
 * must be attached and the response converted to a blob URL first.
 */
export const previewAuthFile = async (url, tokenKey = 'student', fallbackName = 'attachment') => {
  const newWindow = window.open('', '_blank');
  try {
    const response = await fetch(url, { headers: authHeaderFor(tokenKey) });
    await checkFileResponse(response, `Unable to open ${fallbackName} (${response.status || 'unknown'}).`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    if (!newWindow) {
      downloadFile(url, fallbackName, tokenKey);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      return null;
    }
    newWindow.location.href = objectUrl;
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    return newWindow;
  } catch (error) {
    if (newWindow) newWindow.close();
    throw error;
  }
};

// -------------------------------------------------------------------
// AUTH API
// -------------------------------------------------------------------
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// -------------------------------------------------------------------
// PROJECTS API
// -------------------------------------------------------------------
// React StrictMode (and quick remounts) can start the same read twice. Share
// only the in-flight promise — never a cached response — so data stays fresh.
const inFlightReads = new Map();
const dedupeRead = (key, requestFn) => {
  if (inFlightReads.has(key)) return inFlightReads.get(key);
  const request = (async () => {
    try {
      return await requestFn();
    } finally {
      inFlightReads.delete(key);
    }
  })();
  inFlightReads.set(key, request);
  return request;
};

export const projectsAPI = {
  getAll: (params) => api.get('/projects', { params }),
  /**
   * Fetch the complete project list through the existing paginated endpoint.
   * The first request reads the server-provided pagination metadata; any
   * remaining pages are requested in parallel and merged without duplicates.
   */
  getAllPages: (params = {}) => dedupeRead(`projects-all:${JSON.stringify(params)}`, async () => {
    const FETCH_PAGE_SIZE = 100;
    const firstResponse = await api.get('/projects', {
      params: { ...params, page: 1, limit: FETCH_PAGE_SIZE },
    });

    if (!firstResponse.data?.success) {
      return { success: false, projects: [], total: 0 };
    }

    const firstPage = firstResponse.data.projects || [];
    const total = Number(firstResponse.data.pagination?.total ?? firstPage.length);
    const totalPages = Math.max(
      1,
      Number(firstResponse.data.pagination?.totalPages ?? Math.ceil(total / FETCH_PAGE_SIZE))
    );

    const remainingPages = await Promise.all(
      Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
        api.get('/projects', {
          params: { ...params, page: index + 2, limit: FETCH_PAGE_SIZE },
        })
      )
    );

    const collected = [...firstPage];
    remainingPages.forEach((response) => {
      if (!response.data?.success) {
        throw new Error('Unable to load every project page.');
      }
      collected.push(...(response.data.projects || []));
    });

    // A page overlap should never produce a duplicate card.
    const projects = [...new Map(
      collected.map((project) => [project.id ?? project.slug ?? project.project_code, project])
    ).values()];

    return { success: true, projects, total: projects.length };
  }),
  getFeatured: () => api.get('/projects/featured'),
  getDomains: () => dedupeRead('domains', () => api.get('/projects/domains')),
  getCategories: (params) => dedupeRead(
    `categories:${JSON.stringify(params ?? {})}`,
    () => api.get('/projects/categories', { params })
  ),
  getDetails: (identifier) => api.get(`/projects/${identifier}`),
  downloadBasePaper: (id) => `/api/projects/${id}/base-paper`,
  downloadPurchasedFile: (id) => `/api/projects/${id}/download-purchased`,
};

// -------------------------------------------------------------------
// ORDERS & PAYMENTS API
// -------------------------------------------------------------------
export const ordersAPI = {
  checkout: (formData) => api.post('/orders/checkout', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMyOrders: () => api.get('/orders/my-orders'),
  getOrderDetails: (orderRef) => api.get(`/orders/${orderRef}`),
};

// -------------------------------------------------------------------
// INVOICES API (private — PDFs are generated and served by the backend)
// -------------------------------------------------------------------
export const invoicesAPI = {
  getMy: () => api.get('/invoices'),
  get: (invoiceId) => api.get(`/invoices/${invoiceId}`),
  viewUrl: (invoiceId) => `/api/invoices/${invoiceId}/view`,
  downloadUrl: (invoiceId) => `/api/invoices/${invoiceId}/download`,
};

// -------------------------------------------------------------------
// WISHLIST API (student-specific, stored in the database)
// -------------------------------------------------------------------
export const wishlistAPI = {
  get: () => api.get('/wishlist'),
  add: (projectId) => api.post(`/wishlist/${projectId}`),
  remove: (projectId) => api.delete(`/wishlist/${projectId}`),
};

// -------------------------------------------------------------------
// REVIEWS API (public reads + verified-purchase student reviews)
// -------------------------------------------------------------------
export const reviewsAPI = {
  // Public — the backend hard-codes status = 'approved' here.
  getPublic: (identifier) => api.get(`/reviews/public/${encodeURIComponent(identifier)}`),
  // Student-only
  getMy: () => api.get('/reviews/my'),
  eligibility: (projectId) => api.get(`/reviews/eligibility/${projectId}`),
  submit: (data) => api.post('/reviews', data),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  updateByProject: (projectId, data) => api.put(`/reviews/project/${projectId}`, data),
};

// -------------------------------------------------------------------
// SUPPORT CHAT API (student — purchase ownership is verified server-side)
// -------------------------------------------------------------------
export const supportAPI = {
  openConversation: (projectId) => api.post('/support/conversations', { projectId }),
  listConversations: () => api.get('/support/conversations'),
  getMessages: (conversationId) => api.get(`/support/conversations/${conversationId}/messages`),
  sendMessage: (conversationId, content) => api.post(`/support/conversations/${conversationId}/messages`, { content }),
  sendAttachment: (conversationId, formData) => api.post(`/support/conversations/${conversationId}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  markRead: (conversationId) => api.post(`/support/conversations/${conversationId}/read`),
};

// -------------------------------------------------------------------
// SERVICES & COURSES API
// -------------------------------------------------------------------
export const servicesAPI = {
  getAll: () => api.get('/services'),
  getBySlug: (slug) => api.get(`/services/${slug}`),
  getCourses: (params) => api.get('/services/academy/courses', { params }),
  getTestimonials: () => api.get('/services/testimonials'),
};

// -------------------------------------------------------------------
// ENQUIRIES API
// -------------------------------------------------------------------
export const enquiriesAPI = {
  submitTraining: (data) => api.post('/enquiries/training', data),
  submitContact: (data) => api.post('/enquiries/contact', data),
};

// -------------------------------------------------------------------
// SETTINGS API
// -------------------------------------------------------------------
export const settingsAPI = {
  get: () => api.get('/settings'),
};

// -------------------------------------------------------------------
// ADMIN API
// -------------------------------------------------------------------
export const adminAPI = {
  login: (data) => api.post('/admin/login', data),
  getDashboardStats: () => api.get('/admin/dashboard'),
  // Projects
  getProjects: () => api.get('/admin/projects'),
  getProject: (id) => api.get(`/admin/projects/${id}`),
  createProject: (formData, onUploadProgress) => api.post('/admin/projects', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress
  }),
  updateProject: (id, formData, onUploadProgress) => api.put(`/admin/projects/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress
  }),
  deleteProject: (id) => api.delete(`/admin/projects/${id}`),
  restoreProject: (id) => api.post(`/admin/projects/${id}/restore`),
  setProjectStatus: (id, data) => api.patch(`/admin/projects/${id}/status`, data),
  deleteProjectFile: (projectId, fileId) => api.delete(`/admin/projects/${projectId}/files/${fileId}`),
  // Orders
  getOrders: (params) => api.get('/admin/orders', { params }),
  verifyOrder: (orderId) => api.post(`/admin/orders/${orderId}/verify`),
  rejectOrder: (orderId, reason) => api.post(`/admin/orders/${orderId}/reject`, { reason }),
  // Invoices (always generated automatically; these are view/manage helpers)
  getInvoices: () => api.get('/admin/invoices'),
  getInvoice: (invoiceId) => api.get(`/admin/invoices/${invoiceId}`),
  viewInvoiceUrl: (invoiceId) => `/api/admin/invoices/${invoiceId}/view`,
  downloadInvoiceUrl: (invoiceId) => `/api/admin/invoices/${invoiceId}/download`,
  ensureOrderInvoice: (orderId) => api.post(`/admin/orders/${orderId}/invoice`),
  getInvoiceSettings: () => api.get('/admin/invoice-settings'),
  updateInvoiceSettings: (data) => api.put('/admin/invoice-settings', data),
  uploadInvoiceLogo: (formData) => api.post('/admin/invoice-settings/logo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  // Categories
  getCategories: () => api.get('/admin/categories'),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  // Discount campaigns
  getDiscounts: () => api.get('/admin/discounts'),
  getDiscountOptions: () => api.get('/admin/discounts/options'),
  previewDiscount: (data) => api.post('/admin/discounts/preview', data),
  createDiscount: (data) => api.post('/admin/discounts', data),
  updateDiscount: (id, data) => api.put(`/admin/discounts/${id}`, data),
  setDiscountStatus: (id, status) => api.patch(`/admin/discounts/${id}/status`, { status }),
  deleteDiscount: (id) => api.delete(`/admin/discounts/${id}`),
  // Announcement bar
  getAnnouncementSettings: () => api.get('/admin/announcement-settings'),
  updateAnnouncementSettings: (data) => api.put('/admin/announcement-settings', data),
  resetAnnouncementSettings: () => api.post('/admin/announcement-settings/reset'),
  getAnnouncementDefaults: () => api.get('/admin/announcement-settings/defaults'),
  // Customer support conversations
  getSupportConversations: (params) => api.get('/admin/support/conversations', { params }),
  getSupportUnreadCount: () => api.get('/admin/support/unread-count'),
  getSupportConversation: (conversationId) => api.get(`/admin/support/conversations/${conversationId}`),
  replyToSupport: (conversationId, content) => api.post(`/admin/support/conversations/${conversationId}/messages`, { content }),
  sendSupportAttachment: (conversationId, formData) => api.post(`/admin/support/conversations/${conversationId}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  setSupportStatus: (conversationId, status) => api.patch(`/admin/support/conversations/${conversationId}/status`, { status }),
  // Students & Enquiries
  getStudents: () => api.get('/admin/students'),
  // Student reviews & approval workflow
  getReviews: (params) => api.get('/admin/reviews', { params }),
  getReview: (id) => api.get(`/admin/reviews/${id}`),
  approveReview: (id, note = '') => api.patch(`/admin/reviews/${id}/status`, { status: 'approved', note }),
  rejectReview: (id, note = '') => api.patch(`/admin/reviews/${id}/status`, { status: 'rejected', note }),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
  getEnquiries: () => api.get('/admin/enquiries'),
  updateEnquiryStatus: (type, id, data) => api.put(`/admin/enquiries/${type}/${id}`, data),
  // Settings
  updateSettings: (data) => api.put('/admin/settings', data),
};

export default api;
