import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { downloadFile, invoicesAPI, ordersAPI, previewPdf, projectsAPI, reviewsAPI, supportAPI } from '../services/api';
import ReviewForm from '../components/ReviewForm';
import StarRating from '../components/StarRating';
import SupportChatModal from '../components/support/SupportChatModal';
import { 
  User, ShoppingBag, Download, Clock, CheckCircle2, 
  XCircle, FileText, Lock, ShieldCheck, Eye, 
  Phone, AlertCircle, Edit, Save, Loader2, ArrowRight, Star, X, FileDown, MessageCircle
} from 'lucide-react';
const ProjectSupportCard = ({ order, onContact, unreadCount = 0 }) => (
  <div className="relative overflow-visible rounded-xl border border-accent-200 bg-gradient-to-r from-accent-50 via-white to-emerald-50/70 p-4 shadow-sm">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-accent-600 shadow-sm ring-1 ring-accent-100">
          <MessageCircle className="h-4 w-4" />
        </span>
        <div>
          <h4 className="text-xs font-black text-brand-900 sm:text-sm">Need Help With Your Project?</h4>
          <p className="mt-1 max-w-xl text-[11px] leading-5 text-slate-600">
            Having trouble installing, running, or understanding your purchased project? Don't worry! Send us your questions, error messages, or screenshots. Our support team will help you resolve the issue.
          </p>
        </div>
      </div>
      <div className="relative inline-flex shrink-0 overflow-visible">
        <button
          type="button"
          onClick={() => onContact(order)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent-500 px-4 py-2.5 text-[11px] font-black text-white shadow-md shadow-accent-500/20 transition-all hover:-translate-y-0.5 hover:bg-accent-600"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>💬 Contact Support</span>
        </button>
        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread support ${unreadCount === 1 ? 'message' : 'messages'}`}
            className="pointer-events-none absolute -right-2 -top-2 z-20 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-black leading-none text-white shadow-lg ring-2 ring-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </div>
    </div>
  </div>
);
const StudentDashboard = () => {
const { user, updateProfile, settings } = useAuth();
const { count: wishlistCount } = useWishlist();
const [activeTab, setActiveTab] = useState('orders');
const [orders, setOrders] = useState([]);
const [loadingOrders, setLoadingOrders] = useState(true);
const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    college: user?.college || '',
    department: user?.department || '',
    graduation_year: user?.graduation_year || 2025,
  });
  const [profileUpdating, setProfileUpdating] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [viewScreenshotUrl,setViewScreenshotUrl] = useState(null);
  const [downloadingKey, setDownloadingKey] = useState('');
  const [downloadError, setDownloadError] = useState(null);
  const [myReviews, setMyReviews] = useState({});
  const [reviewModal, setReviewModal] = useState({ open: false, order: null, review: null });
  const [reviewNotice, setReviewNotice] = useState({});
  const [reviewToast, setReviewToast] = useState(null);
  const [supportOrder, setSupportOrder] = useState(null);
  const [supportUnread, setSupportUnread] = useState({});
  const supportOrderRef = useRef(null);
  useEffect(() => {
    supportOrderRef.current = supportOrder;
  }, [supportOrder]);
  const loadSupportUnread = useCallback(async () => {
    try {
      const response = await supportAPI.listConversations();
      if (!response.data?.success) return;
      const readingProjectId = supportOrderRef.current?.project_id;
      const next = {};
      (response.data.conversations || []).forEach((conversation) => {
        const isOpenConversation = readingProjectId
          && Number(conversation.projectId) === Number(readingProjectId);
        next[conversation.projectId] = isOpenConversation
          ? 0
          : Number(conversation.unreadCount) || 0;
      });
      setSupportUnread(next);
    } catch {
    }
  },[]);
  useEffect(() => {
    loadSupportUnread();
    const timer = setInterval(loadSupportUnread, 5000);
    return () => clearInterval(timer);
  }, [loadSupportUnread]);
  const handleSupportRead = useCallback((projectId) => {
    setSupportUnread((current) => (
      current[projectId] === 0 ? current : { ...current, [projectId]: 0 }
    ));
  },[]);
  const fetchMyReviews = async () => {
    try {
      const res = await reviewsAPI.getMy();
      if (res.data.success) {
        const byProject = {};
        (res.data.reviews || []).forEach((review) => {
          byProject[review.project_id] = review;
        });
        setMyReviews(byProject);
      }
    } catch (err) {
      console.error('Error fetching student reviews:', err);
    }
  };
  useEffect(() => {
    const fetchOrders = async () => {
      setLoadingOrders(true);
      try {
        const res = await ordersAPI.getMyOrders();
        if (res.data.success) {
          setOrders(res.data.orders);
        }
      } catch (err) {
        console.error('Error fetching student orders:', err);
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchOrders();
    fetchMyReviews();
  }, []);
  useEffect(() => {
    if (!reviewToast) return undefined;
    const timer = setTimeout(() => setReviewToast(null), 4500);
    return () => clearTimeout(timer);
  }, [reviewToast]);
  const handleReviewSaved = async (message, review, isEdit) => {
    setReviewToast({ id: Date.now(), message, isEdit: Boolean(isEdit) });
    if (reviewModal.order?.project_id) {
      setReviewNotice((prev) => ({ ...prev, [reviewModal.order.project_id]: message }));
    }
    await fetchMyReviews();
  };
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileUpdating(true);
    setProfileMsg('');
    try {
      await updateProfile(profileForm);
      setProfileMsg('Profile updated successfully!');
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (err) {
      setProfileMsg(err.message || 'Error updating profile.');
    } finally {
      setProfileUpdating(false);
    }
  };

  const verifiedOrders = orders.filter(o => o.order_status === 'verified');

  const handleDownload = async (order, kind) => {
    const key = `${kind}-${order.project_id}`;
    setDownloadingKey(key);
    setDownloadError(null);
    try {
      if (kind === 'source') {
        await downloadFile(
          projectsAPI.downloadPurchasedFile(order.project_id),
          `${order.project_code || order.project_title}_Source_Code.zip`
        );
      } else {
        await downloadFile(
          projectsAPI.downloadBasePaper(order.project_id),
          `${order.project_code || order.project_title}_IEEE_Base_Paper.pdf`
        );
      }
    } catch (err) {
      setDownloadError({ projectId: order.project_id, message: err.message || 'Unable to download the file.' });
    } finally {
      setDownloadingKey('');
    }
  };
  const handleViewInvoice = async (order) => {
    if (!order.invoice_id) return;
    setDownloadingKey(`invoice-view-${order.order_id}`);
    setDownloadError(null);
    try {
      await previewPdf(invoicesAPI.viewUrl(order.invoice_id), 'student');
    } catch (err) {
      setDownloadError({ projectId: order.project_id, message: err.message || 'Unable to open the invoice.' });
    } finally {
      setDownloadingKey('');
    }
  };
  const handleDownloadInvoice = async (order) => {
    if (!order.invoice_id) return;
    setDownloadingKey(`invoice-${order.order_id}`);
    setDownloadError(null);
    try {
      await downloadFile(
        invoicesAPI.downloadUrl(order.invoice_id),
        `${order.invoice_number || 'invoice'}.pdf`,
        'student'
      );
    } catch (err) {
      setDownloadError({ projectId: order.project_id, message: err.message || 'Unable to download the invoice.' });
    } finally {
      setDownloadingKey('');
    }
  };
  return (
    <div className="font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Student Welcome Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-brand-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 to-accent-500 flex items-center justify-center font-black text-2xl text-white shadow-lg">
            {user?.name ? user.name[0].toUpperCase() : 'S'}
          </div>
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{user?.name}</h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Verified Student
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {user?.email} • {user?.phone}
            </p>
            <p className="text-xs text-brand-300">
              {user?.college ? `${user.college} (${user.department || 'Engineering'})` : 'Engineering Student'}
            </p>
          </div>
        </div>

        {/* Quick Stats Pill */}
        <div className="flex items-center space-x-3 bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-md">
          <div className="text-center px-3">
            <span className="block text-xl font-black text-white">{orders.length}</span>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Orders</span>
          </div>
          <div className="text-center px-3 border-l border-white/10">
            <span className="block text-xl font-black text-emerald-400">{verifiedOrders.length}</span>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Downloads</span>
          </div>
          <Link
            to="/student/wishlist"
            className="text-center px-3 border-l border-white/10 transition-colors hover:text-rose-300"
            title="Open my wishlist"
          >
            <span className="block text-xl font-black text-rose-400">{wishlistCount}</span>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Wishlist</span>
          </Link>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 overflow-x-auto text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-3 px-4 border-b-2 transition-colors shrink-0 flex items-center space-x-1.5 ${
            activeTab === 'orders'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>My Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('purchased')}
          className={`py-3 px-4 border-b-2 transition-colors shrink-0 flex items-center space-x-1.5 ${
            activeTab === 'purchased'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Purchased Projects & Downloads ({verifiedOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={`py-3 px-4 border-b-2 transition-colors shrink-0 flex items-center space-x-1.5 ${
            activeTab === 'payments'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Payment History</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`py-3 px-4 border-b-2 transition-colors shrink-0 flex items-center space-x-1.5 ${
            activeTab === 'profile'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profile Settings</span>
        </button>
      </div>

      {/* TAB CONTENT */}

      {/* 1. MY ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Orders Placed Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                You haven't ordered any IEEE projects yet. Browse our catalog to explore 2025 projects.
              </p>
              <Link
                to="/projects"
                className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
              >
                <span>Browse IEEE Projects</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {orders.map((order) => (
                <div 
                  key={order.order_id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 hover:border-brand-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-xs text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md">
                        {order.order_number}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </span>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {order.order_status === 'verified' && (
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Payment Verified & Active</span>
                        </span>
                      )}
                      {order.order_status === 'pending' && (
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending Admin Verification</span>
                        </span>
                      )}
                      {order.order_status === 'rejected' && (
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Payment Rejected</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-brand-50 text-brand-700">
                          {order.project_code}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">
                          {order.project_title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500">
                        Technology: <span className="font-semibold text-slate-700">{order.technology}</span>
                      </p>
                    </div>

                    <div className="text-right sm:shrink-0">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Amount</span>
                      <span className="text-lg font-black text-slate-900">₹{parseFloat(order.amount).toLocaleString()}</span>
                      {Number(order.discount_amount) > 0 && (
                        <span className="mt-1 block text-[10px] font-bold text-emerald-700">
                          {order.discount_name} · saved ₹{Number(order.discount_amount).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Transaction metadata */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex flex-wrap justify-between items-center gap-2">
                    <div className="space-y-0.5">
                      <div>
                        <span className="text-slate-500">UTR / Transaction ID: </span>
                        <span className="font-mono font-bold text-slate-800">{order.transaction_id || 'N/A'}</span>
                      </div>
                      {order.order_status === 'verified' && order.invoice_number && (
                        <div>
                          <span className="text-slate-500">Paid Invoice: </span>
                          <span className="font-mono font-bold text-emerald-700">{order.invoice_number}</span>
                        </div>
                      )}
                      {downloadError?.projectId === order.project_id && (
                        <div className="text-[11px] text-red-600">{downloadError.message}</div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.order_status === 'verified' && order.invoice_id && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleViewInvoice(order)}
                            disabled={downloadingKey === `invoice-view-${order.order_id}`}
                            className="px-2.5 py-1 rounded bg-white border border-brand-200 hover:bg-brand-50 text-[11px] font-semibold text-brand-700 flex items-center space-x-1 disabled:opacity-60"
                          >
                            {downloadingKey === `invoice-view-${order.order_id}`
                              ? <Loader2 className="w-3 h-3 animate-spin" />
                              : <FileText className="w-3 h-3" />}
                            <span>View Invoice</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(order)}
                            disabled={downloadingKey === `invoice-${order.order_id}`}
                            className="px-2.5 py-1 rounded bg-white border border-brand-200 hover:bg-brand-50 text-[11px] font-semibold text-brand-700 flex items-center space-x-1 disabled:opacity-60"
                          >
                            {downloadingKey === `invoice-${order.order_id}`
                              ? <Loader2 className="w-3 h-3 animate-spin" />
                              : <FileDown className="w-3 h-3" />}
                            <span>Download Invoice</span>
                          </button>
                        </>
                      )}
                      {order.screenshot_url && (
                        <button
                          type="button"
                          onClick={() => setViewScreenshotUrl(order.screenshot_url)}
                          className="px-2.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center space-x-1"
                        >
                          <Eye className="w-3 h-3 text-brand-600" />
                          <span>View Receipt</span>
                        </button>
                      )}

                      {order.order_status === 'verified' ? (
                        <button
                          onClick={() => setActiveTab('purchased')}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Access Downloads</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Downloads unlock upon admin verification
                        </span>
                      )}
                    </div>
                  </div>

                  {order.order_status === 'verified' && (
                    <ProjectSupportCard
                    order={order}
                    onContact={setSupportOrder}
                    unreadCount={supportUnread[order.project_id] || 0}
                  />
                  )}

                  {order.rejection_reason && (
                    <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs">
                      <strong>Rejection Reason:</strong> {order.rejection_reason}. Please contact support at {settings.contact_phone}.
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. MY PURCHASED PROJECTS */}
      {activeTab === 'purchased' && (
        <div className="space-y-6">
          {verifiedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Verified Project Downloads Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                If you recently placed an order via Google Pay, our verification team is reviewing your transaction screenshot. Once verified, all project packages, source code, and base papers will appear here for 1-click download.
              </p>
              <div className="pt-2 flex justify-center space-x-3 text-xs">
                <a
                  href={`tel:${settings.contact_phone || '97893-39435'}`}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Call Helpline: {settings.contact_phone || '97893-39435'}
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {verifiedOrders.map((order) => (
                <div 
                  key={order.order_id}
                  className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-md space-y-5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="px-2.5 py-0.5 rounded text-xs font-mono font-black bg-brand-50 text-brand-700">
                        {order.project_code}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Licensed to You</span>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {order.project_title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Technology: <span className="font-semibold text-slate-700">{order.technology}</span>
                    </p>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-2 text-xs border border-slate-100">
                      <p className="font-bold text-slate-700">Authorized Downloads Included:</p>
                      <ul className="space-y-1 text-slate-600">
                        <li className="flex items-center space-x-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>Complete Executable Source Code & Database</span>
                        </li>
                        <li className="flex items-center space-x-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>IEEE Base Paper & Documentation</span>
                        </li>
                        <li className="flex items-center space-x-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>Presentation PPT & Viva Voice Defense Guide</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(order, 'source')}
                      disabled={downloadingKey === `source-${order.project_id}`}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md transition-all"
                    >
                      {downloadingKey === `source-${order.project_id}`
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Download className="w-4 h-4" />}
                      <span>Download Project Source Code Package</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(order, 'paper')}
                      disabled={downloadingKey === `paper-${order.project_id}`}
                      className="w-full py-2 rounded-xl border border-slate-300 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed text-slate-700 font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      {downloadingKey === `paper-${order.project_id}`
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <FileText className="w-3.5 h-3.5 text-red-500" />}
                      <span>Download IEEE Base Paper (.pdf)</span>
                    </button>

                    {downloadError?.projectId === order.project_id && (
                      <p className="flex items-start space-x-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{downloadError.message}</span>
                      </p>
                    )}
                  </div>
                  {/* Student review — one per verified purchase, editable */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-black text-slate-700">
                        <Star className="w-3.5 h-3.5 text-amber-500" /> Share your experience
                      </span>
                      {myReviews[order.project_id] ? (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          myReviews[order.project_id].status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : myReviews[order.project_id].status === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                        }`}>
                          {myReviews[order.project_id].status === 'approved'
                            ? 'Approved'
                            : myReviews[order.project_id].status === 'rejected'
                              ? 'Rejected'
                              : 'Pending approval'}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400">Not reviewed yet</span>
                      )}
                    </div>
                    {myReviews[order.project_id] && (
                      <div className="space-y-1">
                        <StarRating value={myReviews[order.project_id].rating} size="xs" />
                        <p className="line-clamp-3 text-[11px] leading-5 text-slate-600">
                          “{myReviews[order.project_id].feedback}”
                        </p>
                        {myReviews[order.project_id].status === 'rejected' && myReviews[order.project_id].admin_note && (
                          <p className="text-[10px] font-semibold text-rose-600">
                            Admin note: {myReviews[order.project_id].admin_note}
                          </p>
                        )}
                      </div>
                    )}
                    {reviewNotice[order.project_id] && (
                      <p className="flex items-start space-x-1.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-[10px] font-bold leading-5 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{reviewNotice[order.project_id]}</span>
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReviewNotice((prev) => ({ ...prev, [order.project_id]: '' }));
                        setReviewModal({ open: true, order, review: myReviews[order.project_id] || null });
                      }}
                      className="w-full py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{myReviews[order.project_id] ? 'Edit my review' : 'Write a review'}</span>
                    </button>
                  </div>
                  <ProjectSupportCard
                    order={order}
                    onContact={setSupportOrder}
                    unreadCount={supportUnread[order.project_id] || 0}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* 3. PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-5 border-b border-slate-200">
            <h3 className="font-bold text-sm text-slate-900">UPI / Google Pay Payment Records</h3>
            <p className="text-xs text-slate-500">All submitted transactions with UTR numbers and approval records.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-4">Order Ref</th>
                  <th className="p-4">Project</th>
                  <th className="p-4">Transaction UTR</th>
                  <th className="p-4">Payment Method</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.order_id} className="hover:bg-slate-50/50">
                    <td className="p-4 font-mono font-bold text-slate-800">{o.order_number}</td>
                    <td className="p-4 font-semibold text-slate-800 truncate max-w-[180px]">{o.project_title}</td>
                    <td className="p-4 font-mono text-slate-700">{o.transaction_id || 'N/A'}</td>
                    <td className="p-4 text-slate-600">{o.payment_method || 'Google Pay'}</td>
                    <td className="p-4 font-bold text-slate-900">
                      ₹{parseFloat(o.amount).toLocaleString()}
                      {Number(o.discount_amount) > 0 && <span className="mt-0.5 block text-[10px] font-bold text-emerald-700">{o.discount_name}</span>}
                    </td>
                    <td className="p-4">
                      {o.payment_status === 'verified' && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          Verified
                        </span>
                      )}
                      {o.payment_status === 'pending' && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                          Pending
                        </span>
                      )}
                      {o.payment_status === 'rejected' && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">
                          Rejected
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {o.screenshot_url ? (
                        <button
                          onClick={() => setViewScreenshotUrl(o.screenshot_url)}
                          className="text-brand-600 hover:text-brand-800 font-semibold underline"
                        >
                          View
                        </button>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* 4. PROFILE MANAGEMENT */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 max-w-2xl shadow-sm space-y-6">
          <div>
            <h3 className="font-bold text-base text-slate-900">Personal & Academic Details</h3>
            <p className="text-xs text-slate-500">Update your college credentials for project licensing certificates.</p>
          </div>
          {profileMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs">
              {profileMsg}
            </div>
          )}
          <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email (Cannot be modified)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mobile Phone Number</label>
              <input
                type="tel"
                required
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">College / University</label>
                <input
                  type="text"
                  value={profileForm.college}
                  onChange={(e) => setProfileForm({ ...profileForm, college: e.target.value })}
                  placeholder="e.g. Anna University"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={profileForm.department}
                  onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Graduation Year</label>
              <input
                type="number"
                value={profileForm.graduation_year}
                onChange={(e) => setProfileForm({ ...profileForm, graduation_year: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={profileUpdating}
              className="px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow disabled:opacity-50 flex items-center space-x-1"
            >
              {profileUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1" />}
              <span>Save Changes</span>
            </button>
          </form>
        </div>
      )}
      {/* Review success toast */}
      {reviewToast && (
        <div
          role="status"
          className="fixed right-4 top-4 z-[70] flex max-w-sm items-start gap-3 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-3 text-xs font-bold text-emerald-900 shadow-xl backdrop-blur-sm animate-fadeIn"
        >
          <span className="rounded-xl bg-emerald-100 p-1.5 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <span className="flex-1 leading-5">{reviewToast.message}</span>
          <button
            type="button"
            onClick={() => setReviewToast(null)}
            className="rounded-lg p-1 text-emerald-700/60 transition-colors hover:bg-emerald-50 hover:text-emerald-800"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* Review submit / edit modal */}
      {reviewModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <ReviewForm
              projectId={reviewModal.order?.project_id}
              projectTitle={reviewModal.order?.project_title}
              review={reviewModal.review}
              onSuccess={handleReviewSaved}
              onCancel={() => setReviewModal({ open: false, order: null, review: null })}
            />
          </div>
        </div>
      )}
      {/* Screenshot Viewer Modal */}
      {viewScreenshotUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h4 className="font-bold text-sm text-slate-900">Payment Screenshot</h4>
              <button onClick={() => setViewScreenshotUrl(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="flex justify-center bg-slate-100 p-2 rounded-xl">
              <img 
                src={viewScreenshotUrl} 
                alt="Payment Receipt" 
                className="max-h-96 w-auto object-contain rounded-lg shadow-sm"
              />
            </div>
            <div className="text-right">
              <button 
                onClick={() => setViewScreenshotUrl(null)}
                className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Project support chat — only reachable from a verified purchase card */}
      {supportOrder && (
        <SupportChatModal
          key={supportOrder.id || supportOrder.project_id}
          open
          order={supportOrder}
          onClose={() => setSupportOrder(null)}
          onRead={handleSupportRead}
        />
      )}
    </div>
  );
};
export default StudentDashboard;