import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAPI, downloadFile, previewPdf, settingsAPI } from '../services/api';
import Logo from '../components/ui/Logo';
import defaultInvoiceLogo from '../assets/brand/s3prz-logo.png';
import ProjectThumb from '../components/ui/ProjectThumb';
import ProjectEditor from '../components/admin/ProjectEditor';
import CategoryManager from '../components/admin/CategoryManager';
import ReviewManager from '../components/admin/ReviewManager';
import DiscountManager from '../components/admin/DiscountManager';
import AnnouncementManager from '../components/admin/AnnouncementManager';
import SupportManager from '../components/admin/SupportManager';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import {
  LayoutDashboard, FolderOpen, ShoppingBag, Users, Settings,
  LogOut, ShieldCheck, TrendingUp, IndianRupee, Clock,
  CheckCircle2, XCircle, Eye, EyeOff, Trash2, Plus, Edit3,
  AlertCircle, Loader2, ChevronRight, BookOpen, MessageSquare,
  Menu, X, Search, Star, RotateCcw, ExternalLink, Tags,
  Image as ImageIcon, Video, Check, Pencil, Filter, Activity,
  FileText, FileDown, Percent, Megaphone, Headphones,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'orders', label: 'Orders & payments', icon: ShoppingBag },
  { id: 'discounts', label: 'Discounts', icon: Percent },
  { id: 'announcement', label: 'Announcement Bar', icon: Megaphone },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'support', label: 'Customer Support', icon: Headphones },
  { id: 'reviews', label: 'Student reviews', icon: Star },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  { id: 'settings', label: 'Website settings', icon: Settings },
  { id: 'invoices', label: 'Invoice settings', icon: FileText },
];

const PAGE_META = {
  dashboard: { title: 'Dashboard overview', description: 'A live snapshot of projects, students and purchase activity.' },
  projects: { title: 'Project management', description: 'Create, edit and publish every detail of your IEEE project catalogue.' },
  orders: { title: 'Orders & payments', description: 'Verify manual UPI transactions and manage student purchases.' },
  discounts: { title: 'Discounts', description: 'Create, schedule and manage project offers and campaign pricing.' },
  announcement: { title: 'Announcement Bar', description: 'Control the scrolling message, colours, speed and visibility on the public website.' },
  students: { title: 'Students', description: 'Registered learners and their verified purchase history.' },
  support: { title: 'Customer Support / Messages', description: 'Reply to verified purchasers about the projects they have bought.' },
  reviews: { title: 'Student reviews', description: 'Approve, reject and moderate feedback from verified purchasers.' },
  categories: { title: 'Project categories', description: 'Organise the catalogue while preserving all original categories.' },
  enquiries: { title: 'Enquiries', description: 'Training and contact requests received through the website.' },
  settings: { title: 'Website settings', description: 'Contact details, UPI configuration and homepage text.' },
  invoices: { title: 'Invoice settings', description: 'Company branding, tax configuration and the footer printed on paid invoices.' },
};

const SETTINGS_KEYS = [
  'contact_phone', 'contact_email', 'upi_id', 'upi_number',
  'upi_payee_name', 'office_address', 'company_tagline', 'hero_badge',
];

const INVOICE_SETTINGS_KEYS = [
  'invoice_company_name', 'invoice_company_logo', 'invoice_company_website',
  'invoice_company_email', 'invoice_company_phone', 'invoice_company_address',
  'invoice_gst_number', 'invoice_footer_message', 'invoice_number_prefix',
  'invoice_tax_enabled', 'invoice_tax_name', 'invoice_tax_percent',
];

const StatCard = ({ title, value, subtitle, icon: Icon, tone }) => (
  <div className="surface p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <span className={`rounded-xl p-2.5 ${tone}`}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-black tracking-tight text-brand-900">{value}</p>
        {subtitle && <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p>}
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const styles = {
    verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ring-1 ring-inset ${styles[status] || 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
      {status === 'verified' && <CheckCircle2 className="h-3 w-3" />}
      {status === 'pending' && <Clock className="h-3 w-3" />}
      {status === 'rejected' && <XCircle className="h-3 w-3" />}
      {status || '—'}
    </span>
  );
};

const EmptyRow = ({ message }) => (
  <tr>
    <td colSpan="10" className="px-4 py-10 text-center text-xs font-semibold text-slate-400">{message}</td>
  </tr>
);

const AdminDashboard = () => {
  const { admin, adminLogout, refreshSettings } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [students, setStudents] = useState([]);
  const [enquiries, setEnquiries] = useState({ training: [], contact: [] });
  const [settingsForm, setSettingsForm] = useState(Object.fromEntries(SETTINGS_KEYS.map((key) => [key, ''])));
  const [invoiceForm, setInvoiceForm] = useState(Object.fromEntries(INVOICE_SETTINGS_KEYS.map((key) => [key, ''])));
  const [invoiceLogoBusy, setInvoiceLogoBusy] = useState(false);
  const [supportUnread, setSupportUnread] = useState(0);
  const handleSupportUnread = useCallback((count) => setSupportUnread(count), []);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false });
  const [editorState, setEditorState] = useState({ open: false, project: null });
  const [projectQuery, setProjectQuery] = useState('');
  const [projectStatus, setProjectStatus] = useState('all');
  const [projectCategory, setProjectCategory] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDashboard = useCallback(async () => {
    try {
      const response = await adminAPI.getDashboardStats();
      if (response.data.success) setStats(response.data.stats);
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to load dashboard statistics.', 'error');
    }
  }, [notify]);

  const loadTabData = useCallback(async (tab) => {
    setLoading(true);
    try {
      if (tab === 'projects') {
        const [projectResponse, categoryResponse] = await Promise.all([
          adminAPI.getProjects(),
          adminAPI.getCategories(),
        ]);
        if (projectResponse.data.success) setProjects(projectResponse.data.projects || []);
        if (categoryResponse.data.success) setCategories(categoryResponse.data.categories || []);
      } else if (tab === 'categories') {
        const response = await adminAPI.getCategories();
        if (response.data.success) setCategories(response.data.categories || []);
      } else if (tab === 'orders') {
        const response = await adminAPI.getOrders();
        if (response.data.success) setOrders(response.data.orders || []);
      } else if (tab === 'students') {
        const response = await adminAPI.getStudents();
        if (response.data.success) setStudents(response.data.students || []);
      } else if (tab === 'enquiries') {
        const response = await adminAPI.getEnquiries();
        if (response.data.success) setEnquiries(response.data);
      } else if (tab === 'settings') {
        const response = await settingsAPI.get();
        if (response.data.success) {
          const loaded = response.data.settings || {};
          setSettingsForm(Object.fromEntries(SETTINGS_KEYS.map((key) => [key, loaded[key] || ''])));
        }
      } else if (tab === 'invoices') {
        const response = await adminAPI.getInvoiceSettings();
        if (response.data.success) {
          const loaded = response.data.settings || {};
          setInvoiceForm(Object.fromEntries(INVOICE_SETTINGS_KEYS.map((key) => [key, loaded[key] || ''])));
        }
      }
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to load this section.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // The sidebar badge reflects global unread conversations, independent of
  // which section is open. Polling also keeps it fresh when a student sends a
  // message while the admin is working elsewhere in the dashboard.
  const loadSupportUnread = useCallback(async () => {
    try {
      const response = await adminAPI.getSupportUnreadCount();
      if (response.data?.success) setSupportUnread(Number(response.data.count) || 0);
    } catch {
      // Keep the previous count; the next poll will retry.
    }
  }, []);

  useEffect(() => {
    // Fetch immediately, then keep the badge fresh from the external API.
    // eslint-disable-next-line react/set-state-in-effect
    loadSupportUnread();
    const timer = setInterval(loadSupportUnread, 10000);
    return () => clearInterval(timer);
  }, [loadSupportUnread]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    if (tab === 'dashboard') loadDashboard();
    else loadTabData(tab);
  };

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login');
  };

  const openConfirm = (config) => setConfirmState({ ...config, open: true });
  const closeConfirm = () => setConfirmState({ open: false });

  const runConfirmedAction = async (reason) => {
    const action = confirmState;
    closeConfirm();
    try {
      let response;
      if (action.type === 'deleteProject') {
        response = await adminAPI.deleteProject(action.id);
      } else if (action.type === 'restoreProject') {
        response = await adminAPI.restoreProject(action.id);
      } else if (action.type === 'verifyOrder') {
        response = await adminAPI.verifyOrder(action.id);
      } else if (action.type === 'rejectOrder') {
        response = await adminAPI.rejectOrder(action.id, reason);
      }
      notify(response?.data?.message || 'Action completed.');
      if (action.type === 'deleteProject' || action.type === 'restoreProject') {
        await Promise.all([loadTabData('projects'), loadDashboard()]);
      } else {
        await Promise.all([loadTabData('orders'), loadDashboard()]);
      }
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to complete this action.', 'error');
    }
  };

  const handleStatusToggle = async (project, field) => {
    const nextValue = !Boolean(project[field]);
    try {
      const response = await adminAPI.setProjectStatus(project.id, { [field]: nextValue ? 1 : 0 });
      setProjects((prev) => prev.map((item) => (
        item.id === project.id ? { ...item, [field]: nextValue ? 1 : 0 } : item
      )));
      notify(response.data.message);
      loadDashboard();
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to update project status.', 'error');
    }
  };

  const openEditor = async (project = null) => {
    if (project) {
      try {
        setLoading(true);
        const response = await adminAPI.getProject(project.id);
        setEditorState({ open: true, project: response.data.project || project });
      } catch (error) {
        notify(error.response?.data?.message || 'Unable to load the project for editing.', 'error');
        setEditorState({ open: true, project });
      } finally {
        setLoading(false);
      }
      return;
    }
    let list = categories;
    if (!list.length) {
      const response = await adminAPI.getCategories();
      list = response.data.categories || [];
      setCategories(list);
    }
    setEditorState({ open: true, project: null });
  };

  const handleEditorSaved = async (data, wasEdit) => {
    setEditorState({ open: false, project: null });
    notify(data?.message || (wasEdit ? 'Project updated.' : 'Project created.'));
    await Promise.all([loadTabData('projects'), loadDashboard()]);
  };
  const handleUpdateSettings = async (event) => {
    event.preventDefault();
    try {
      const response = await adminAPI.updateSettings(settingsForm);
      notify(response.data.message);
      await refreshSettings();
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to save website settings.', 'error');
    }
  };

  const handleUpdateInvoiceSettings = async (event) => {
    event.preventDefault();
    try {
      const response = await adminAPI.updateInvoiceSettings(invoiceForm);
      notify(response.data.message || 'Invoice settings saved.');
      if (response.data.settings) {
        setInvoiceForm(Object.fromEntries(INVOICE_SETTINGS_KEYS.map((key) => [key, response.data.settings[key] || ''])));
      }
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to save invoice settings.', 'error');
    }
  };
  const handleInvoiceLogoUpload = async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setInvoiceLogoBusy(true);
    try {
      const formData = new FormData();
      formData.append('invoice_logo', file);
      const response = await adminAPI.uploadInvoiceLogo(formData);
      notify(response.data.message || 'Company logo updated.');
      if (response.data.logo) {
        setInvoiceForm((prev) => ({ ...prev, invoice_company_logo: response.data.logo }));
      }
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to upload the logo.', 'error');
    } finally {
      setInvoiceLogoBusy(false);
      input.value = '';
    }
  };
  const handleViewAdminInvoice = async (invoiceId) => {
    try {
      await previewPdf(adminAPI.viewInvoiceUrl(invoiceId), 'admin');
    } catch (error) {
      notify(error.message || 'Unable to open the invoice.', 'error');
    }
  };
  const handleDownloadAdminInvoice = async (invoiceId, invoiceNumber) => {
    try {
      await downloadFile(adminAPI.downloadInvoiceUrl(invoiceId), `${invoiceNumber || 'invoice'}.pdf`, 'admin');
    } catch (error) {
      notify(error.message || 'Unable to download the invoice.', 'error');
    }
  };

  const handleEnquiryStatus = async (type, id, status) => {
    try {
      const response = await adminAPI.updateEnquiryStatus(type, id, { status });
      notify(response.data.message);
      await loadTabData('enquiries');
    } catch (error) {
      notify(error.response?.data?.message || 'Unable to update enquiry.', 'error');
    }
  };

  const filteredProjects = useMemo(() => {
    const query = projectQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (projectStatus === 'active' && !project.is_active) return false;
      if (projectStatus === 'hidden' && project.is_active) return false;
      if (projectStatus === 'featured' && !project.is_featured) return false;
      if (projectCategory !== 'all' && String(project.category_id) !== String(projectCategory)) return false;
      if (!query) return true;
      return `${project.project_code} ${project.title} ${project.technology} ${project.category_name || ''}`
        .toLowerCase().includes(query);
    });
  }, [projects, projectQuery, projectStatus, projectCategory]);

  const filteredOrders = useMemo(() => (
    orderFilter === 'all' ? orders : orders.filter((order) => order.payment_status === orderFilter)
  ), [orders, orderFilter]);

  const progressValue = (value, total) => (total > 0 ? Math.round((value / total) * 100) : 0);
  const meta = PAGE_META[activeTab];

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-brand-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/5 bg-brand-950 text-white transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="rounded-xl bg-white px-2.5 py-2 shadow-sm"><Logo height={28} /></div>
          <div className="min-w-0">
            <p className="text-sm font-black leading-tight">S3-PRZ</p>
            <p className="text-[10px] font-semibold text-slate-400">Admin control centre</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500/20 text-sm font-black text-accent-300">
            {admin?.name?.[0]?.toUpperCase() || 'A'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-100">{admin?.name || 'Administrator'}</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">{admin?.role || 'admin'}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                  active ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.id === 'orders' && stats?.pendingPayments > 0 && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-300">{stats.pendingPayments}</span>
                )}
                {item.id === 'reviews' && stats?.pendingReviews > 0 && (
                  <span className="rounded-full bg-orange-400/20 px-2 py-0.5 text-[10px] text-orange-300">{stats.pendingReviews}</span>
                )}
                {item.id === 'support' && supportUnread > 0 && (
                  <span className="rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] text-sky-200">{supportUnread}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <a
            href="/projects"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" /> View public website
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-black text-brand-900 sm:text-xl">{meta.title}</h1>
              <p className="mt-0.5 truncate text-[10px] text-slate-500 sm:text-xs">{meta.description}</p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700 sm:flex">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure session
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Dashboard */}
          {activeTab === 'dashboard' && (
            <>
              {loading && !stats ? (
                <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-accent-600" /></div>
              ) : stats ? (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                    <StatCard title="Students" value={stats.totalStudents} subtitle="Registered accounts" icon={Users} tone="bg-blue-50 text-blue-600" />
                    <StatCard title="Projects" value={stats.totalProjects} subtitle={`${stats.activeProjects} live · ${stats.inactiveProjects} hidden`} icon={FolderOpen} tone="bg-violet-50 text-violet-600" />
                    <StatCard title="Categories" value={stats.totalCategories} subtitle={`${stats.featuredProjects} featured projects`} icon={Tags} tone="bg-sky-50 text-sky-600" />
                    <StatCard title="Orders" value={stats.totalOrders} subtitle={`${stats.pendingOrders} awaiting action`} icon={ShoppingBag} tone="bg-orange-50 text-orange-600" />
                    <StatCard title="Verified revenue" value={`₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`} subtitle={`${stats.verifiedOrders} verified orders`} icon={IndianRupee} tone="bg-emerald-50 text-emerald-600" />
                    <StatCard title="Pending UPI" value={stats.pendingPayments} subtitle="Manual verification queue" icon={Clock} tone="bg-amber-50 text-amber-600" />
                  </div>

                  <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                    <section className="surface overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div>
                          <h2 className="text-sm font-black text-brand-900">Recent purchase activity</h2>
                          <p className="text-[11px] text-slate-500">Newest orders and their payment review status.</p>
                        </div>
                        <button type="button" onClick={() => switchTab('orders')} className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-700 hover:underline">
                          All orders <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                            <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Payment</th></tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(stats.recentOrders || []).length === 0 ? <EmptyRow message="No orders have been placed yet." /> : stats.recentOrders.map((order) => (
                              <tr key={order.id} className="hover:bg-slate-50/60">
                                <td className="px-4 py-3 font-mono font-bold text-brand-700">{order.order_number}</td>
                                <td className="px-4 py-3"><span className="block font-semibold text-brand-900">{order.student_name}</span><span className="text-[10px] text-slate-400">{order.student_email}</span></td>
                                <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{order.project_title}</td>
                                <td className="px-4 py-3 font-black text-brand-900">₹{Number(order.amount || 0).toLocaleString('en-IN')}</td>
                                <td className="px-4 py-3"><StatusBadge status={order.payment_status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className="surface space-y-5 p-5">
                      <div>
                        <h2 className="text-sm font-black text-brand-900">Catalogue health</h2>
                        <p className="text-[11px] text-slate-500">Live visibility and purchase conversion at a glance.</p>
                      </div>
                      {[
                        { label: 'Published projects', value: progressValue(stats.activeProjects, stats.totalProjects), color: 'bg-emerald-500', icon: FolderOpen },
                        { label: 'Featured projects', value: progressValue(stats.featuredProjects, stats.totalProjects), color: 'bg-accent-500', icon: Star },
                        { label: 'Verified orders', value: progressValue(stats.verifiedOrders, stats.totalOrders), color: 'bg-blue-500', icon: CheckCircle2 },
                         { label: 'Approved reviews', value: progressValue(stats.approvedReviews, stats.totalReviews), color: 'bg-amber-500', icon: Star },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <div key={item.label}>
                            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold text-slate-600">
                              <Icon className="h-3.5 w-3.5 text-slate-400" />
                              <span className="flex-1">{item.label}</span>
                              <span className="text-brand-900">{item.value}%</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                              <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.value}%` }} />
                            </div>
                          </div>
                        );
                      })}
                      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                        <div className="rounded-xl bg-amber-50 p-3">
                          <p className="text-[10px] font-bold text-amber-700">Pending payments</p>
                          <p className="mt-1 text-lg font-black text-amber-900">{stats.pendingPayments}</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-3">
                          <p className="text-[10px] font-bold text-emerald-700">Verified payments</p>
                          <p className="mt-1 text-lg font-black text-emerald-900">{stats.verifiedPayments}</p>
                        </div>
                      </div>
                    </section>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                    {[
                      { label: 'Add a project', description: 'Create and publish a new IEEE project.', icon: Plus, tab: 'projects', tone: 'bg-accent-50 text-accent-700' },
                      { label: 'Create a discount', description: 'Launch a percentage or fixed-price offer.', icon: Percent, tab: 'discounts', tone: 'bg-emerald-50 text-emerald-700' },
                      { label: 'Review payments', description: `${stats.pendingPayments} UPI transactions need review.`, icon: ShieldCheck, tab: 'orders', tone: 'bg-amber-50 text-amber-700' },
                      { label: 'Moderate reviews', description: `${stats.pendingReviews || 0} student reviews await a decision.`, icon: Star, tab: 'reviews', tone: 'bg-orange-50 text-orange-700' },
                      { label: 'Manage categories', description: 'Keep catalogue filters organised.', icon: Tags, tab: 'categories', tone: 'bg-sky-50 text-sky-700' },
                      { label: 'Website settings', description: 'Update UPI and contact information.', icon: Settings, tab: 'settings', tone: 'bg-violet-50 text-violet-700' },
                    ].map((action) => {
                      const Icon = action.icon;
                      return (
                        <button key={action.label} type="button" onClick={() => switchTab(action.tab)} className="surface group p-4 text-left transition-all hover:-translate-y-1 hover:border-accent-300">
                          <span className={`inline-flex rounded-xl p-2 ${action.tone}`}><Icon className="h-4 w-4" /></span>
                          <p className="mt-3 text-xs font-black text-brand-900">{action.label}</p>
                          <p className="mt-1 text-[10px] leading-5 text-slate-500">{action.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* Projects */}
          {activeTab === 'projects' && (
            <div className="space-y-5">
              <div className="surface flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={projectQuery}
                    onChange={(event) => setProjectQuery(event.target.value)}
                    placeholder="Search by code, title, category or technology..."
                    className="input !py-2 pl-9 text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 text-slate-400"><Filter className="h-4 w-4" /></div>
                  <select value={projectStatus} onChange={(event) => setProjectStatus(event.target.value)} className="input !w-auto !py-2 text-xs">
                    <option value="all">All statuses</option>
                    <option value="active">Published</option>
                    <option value="hidden">Hidden</option>
                    <option value="featured">Featured</option>
                  </select>
                  <select value={projectCategory} onChange={(event) => setProjectCategory(event.target.value)} className="input !w-auto !py-2 text-xs">
                    <option value="all">All categories</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                  <button type="button" onClick={() => openEditor()} className="btn-primary !px-4 !py-2 text-xs">
                    <Plus className="h-4 w-4" /> Add project
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">Showing {filteredProjects.length} of {projects.length} projects</p>
                <button type="button" onClick={() => loadTabData('projects')} className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-700 hover:underline">
                  <RotateCcw className="h-3.5 w-3.5" /> Refresh
                </button>
              </div>

              {loading ? (
                <div className="flex min-h-[40vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-accent-600" /></div>
              ) : filteredProjects.length === 0 ? (
                <div className="surface flex flex-col items-center justify-center gap-2 py-16 text-center">
                  <FolderOpen className="h-8 w-8 text-slate-300" />
                  <p className="text-sm font-bold text-brand-900">No projects matched your filters</p>
                  <p className="text-xs text-slate-500">Try another search or create a new project.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredProjects.map((project) => (
                    <article key={project.id} className="surface flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
                      <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl border border-slate-100 lg:w-52">
                        <ProjectThumb project={project} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-brand-900 px-2 py-0.5 font-mono text-[10px] font-black text-white">{project.project_code}</span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{project.category_name || 'Uncategorised'}</span>
                          {project.is_featured && <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700"><Star className="h-3 w-3" /> Featured</span>}
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${project.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {project.is_active ? 'Published' : 'Hidden'}
                          </span>
                        </div>
                        <h3 className="mt-2 truncate text-sm font-black text-brand-900" title={project.title}>{project.title}</h3>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-500">{project.short_description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-400">
                          <span>IEEE {project.ieee_year}</span>
                          <span className="text-brand-900">₹{Number(project.price || 0).toLocaleString('en-IN')}</span>
                          <span className="inline-flex items-center gap-1"><ImageIcon className="h-3 w-3" /> {project.image_url ? 'Card image' : 'No image'}</span>
                          <span className="inline-flex items-center gap-1"><Video className="h-3 w-3" /> {project.demo_video_url ? 'Video' : 'No video'}</span>
                          <span>{project.screenshot_count || 0} screenshots</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 lg:w-48 lg:grid-cols-1">
                        <button type="button" onClick={() => openEditor(project)} className="btn-outline !px-3 !py-2 text-[11px]">
                          <Edit3 className="h-3.5 w-3.5" /> Edit details
                        </button>
                        <button type="button" onClick={() => handleStatusToggle(project, 'is_featured')} className="btn-outline !px-3 !py-2 text-[11px]">
                          <Star className={`h-3.5 w-3.5 ${project.is_featured ? 'fill-amber-400 text-amber-500' : ''}`} />
                          {project.is_featured ? 'Unfeature' : 'Feature'}
                        </button>
                        <button type="button" onClick={() => handleStatusToggle(project, 'is_active')} className="btn-outline !px-3 !py-2 text-[11px]">
                          {project.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {project.is_active ? 'Hide' : 'Publish'}
                        </button>
                        <div className="col-span-2 grid grid-cols-2 gap-2 lg:col-span-1">
                          {!project.is_active && (
                            <button
                              type="button"
                              onClick={() => openConfirm({
                                type: 'restoreProject', id: project.id,
                                title: 'Restore this project?', message: `“${project.title}” will be published again.`,
                                confirmLabel: 'Restore', tone: 'success',
                              })}
                              className="rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <RotateCcw className="mx-auto h-3.5 w-3.5" /> Restore
                            </button>
                          )}
                          {project.is_active && (
                            <a
                              href={`/projects/${project.slug || project.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-xl border border-slate-200 px-2 py-2 text-center text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                            >
                              <ExternalLink className="mx-auto h-3.5 w-3.5" /> View
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openConfirm({
                              type: 'deleteProject', id: project.id,
                              title: 'Delete or deactivate project?',
                              message: `“${project.title}” will be hidden from the public catalogue. If it has purchase history, it is safely deactivated instead of deleted.`,
                              confirmLabel: 'Deactivate / delete',
                            })}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="mx-auto h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Orders */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="surface flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                <div>
                  <h2 className="text-sm font-black text-brand-900">Payment verification queue</h2>
                  <p className="text-[11px] text-slate-500">Approve only after matching the UTR with the bank statement. A paid invoice is generated automatically on verification.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => loadTabData('orders')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
                    <RotateCcw className="h-3 w-3" /> Refresh
                  </button>
                  <select value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)} className="input !w-auto !py-2 text-xs">
                    <option value="all">All payments</option>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="surface overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Order #</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Project</th>
                        <th className="px-4 py-3">Applied offer</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">UTR</th><th className="px-4 py-3">Screenshot</th>
                        <th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? <EmptyRow message="Loading orders..." /> : filteredOrders.length === 0 ? <EmptyRow message="No orders found for this filter." /> : filteredOrders.map((order) => (
                        <tr key={order.order_id} className={order.payment_status === 'pending' ? 'bg-amber-50/30' : ''}>
                          <td className="px-4 py-3 font-mono font-bold text-brand-700">
                            {order.order_number}
                            {order.invoice_number && (
                              <span className="mt-0.5 block font-sans text-[10px] font-semibold text-emerald-700">{order.invoice_number}</span>
                            )}
                          </td>
                          <td className="px-4 py-3"><span className="block font-semibold text-brand-900">{order.student_name}</span><span className="text-[10px] text-slate-400">{order.student_email}</span></td>
                          <td className="px-4 py-3"><span className="font-mono text-[10px] font-bold text-accent-700">{order.project_code}</span><span className="block max-w-[220px] truncate text-slate-600">{order.project_title}</span></td>
                          <td className="px-4 py-3">
                            {order.discount_name ? (
                              <div>
                                <span className="block max-w-[150px] truncate text-[11px] font-black text-emerald-700">{order.discount_name}</span>
                                <span className="text-[10px] text-slate-400">Saved ₹{Number(order.discount_amount || 0).toLocaleString('en-IN')}</span>
                              </div>
                            ) : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-4 py-3 font-black text-brand-900">₹{Number(order.amount || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{order.transaction_id || '—'}</td>
                          <td className="px-4 py-3">
                            {order.screenshot_url ? (
                              <a href={order.screenshot_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-accent-700 hover:underline"><Eye className="h-3.5 w-3.5" /> View</a>
                            ) : <span className="text-slate-400">None</span>}
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={order.payment_status} /></td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              {order.payment_status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openConfirm({ type: 'verifyOrder', id: order.order_id, title: 'Verify this payment?', message: `Confirm that UTR ${order.transaction_id} has been received. The student will immediately unlock all project files and a paid invoice will be generated.`, confirmLabel: 'Verify payment', tone: 'success' })}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    Verify
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openConfirm({ type: 'rejectOrder', id: order.order_id, title: 'Reject this payment?', message: `Order ${order.order_number} will be marked as rejected. Provide a reason for the student.`, confirmLabel: 'Reject payment', requireReason: true })}
                                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-rose-700"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-400">Reviewed</span>
                              )}
                              {order.invoice_id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleViewAdminInvoice(order.invoice_id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1.5 text-[10px] font-bold text-brand-700 hover:bg-brand-100"
                                  >
                                    <FileText className="h-3 w-3" /> View Invoice
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadAdminInvoice(order.invoice_id, order.invoice_number)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1.5 text-[10px] font-bold text-brand-700 hover:bg-brand-100"
                                  >
                                    <FileDown className="h-3 w-3" /> Download
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Discounts */}
          {activeTab === 'discounts' && <DiscountManager notify={notify} />}

          {/* Announcement bar */}
          {activeTab === 'announcement' && <AnnouncementManager notify={notify} />}

          {/* Customer support conversations */}
          {activeTab === 'support' && (
            <SupportManager notify={notify} onUnreadChange={handleSupportUnread} />
          )}

          {/* Students */}
          {activeTab === 'students' && (
            <div className="surface overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-black text-brand-900">Registered students ({students.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">College</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Verified spend</th><th className="px-4 py-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? <EmptyRow message="Loading students..." /> : students.length === 0 ? <EmptyRow message="No students have registered yet." /> : students.map((student) => (
                      <tr key={student.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-bold text-brand-900">{student.name}</td>
                        <td className="px-4 py-3 text-slate-600">{student.email}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{student.phone}</td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{student.college || '—'}</td>
                        <td className="px-4 py-3 font-bold text-accent-700">{student.total_orders}</td>
                        <td className="px-4 py-3 font-bold text-emerald-700">₹{Number(student.total_spent || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${student.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{student.is_active ? 'Active' : 'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Student reviews & approval workflow */}
          {activeTab === 'reviews' && (
            <ReviewManager notify={notify} onStatsRefresh={loadDashboard} />
          )}

          {/* Categories */}
          {activeTab === 'categories' && (
            loading ? <div className="flex min-h-[40vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-accent-600" /></div> : (
              <CategoryManager categories={categories} onRefresh={() => loadTabData('categories')} notify={notify} />
            )
          )}

          {/* Enquiries */}
          {activeTab === 'enquiries' && (
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="surface overflow-hidden">
                <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
                  <BookOpen className="h-4 w-4 text-accent-600" />
                  <h2 className="text-sm font-black text-brand-900">Training enquiries ({enquiries.training?.length || 0})</h2>
                </div>
                <div className="space-y-3 p-4">
                  {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent-600" /> : (enquiries.training || []).length === 0 ? <p className="py-8 text-center text-xs text-slate-400">No training enquiries yet.</p> : enquiries.training.map((enquiry) => (
                    <div key={enquiry.id} className="rounded-xl border border-slate-100 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-brand-900">{enquiry.name}</p>
                          <p className="text-[10px] text-slate-500">{enquiry.email} · {enquiry.phone}</p>
                        </div>
                        <select
                          value={enquiry.status}
                          onChange={(event) => handleEnquiryStatus('training', enquiry.id, event.target.value)}
                          className="input !w-auto !py-1.5 text-[10px]"
                        >
                          {['new', 'contacted', 'enrolled', 'closed'].map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </div>
                      <p className="mt-2 text-[10px] font-bold text-accent-700">{enquiry.course_name || enquiry.training_type || 'General enquiry'}</p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-600">{enquiry.message || 'No message supplied.'}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="surface overflow-hidden">
                <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
                  <MessageSquare className="h-4 w-4 text-accent-600" />
                  <h2 className="text-sm font-black text-brand-900">Contact enquiries ({enquiries.contact?.length || 0})</h2>
                </div>
                <div className="space-y-3 p-4">
                  {loading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent-600" /> : (enquiries.contact || []).length === 0 ? <p className="py-8 text-center text-xs text-slate-400">No contact messages yet.</p> : enquiries.contact.map((enquiry) => (
                    <div key={enquiry.id} className="rounded-xl border border-slate-100 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-brand-900">{enquiry.name}</p>
                          <p className="text-[10px] text-slate-500">{enquiry.email} · {enquiry.phone}</p>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${enquiry.status === 'new' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{enquiry.status}</span>
                      </div>
                      <p className="mt-2 text-[11px] font-bold text-brand-700">{enquiry.subject}</p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-600">{enquiry.message}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Settings */}
          {activeTab === 'settings' && (
            <form onSubmit={handleUpdateSettings} className="surface max-w-4xl space-y-6 p-5 sm:p-7">
              <div>
                <h2 className="text-sm font-black text-brand-900">Website configuration</h2>
                <p className="mt-1 text-[11px] text-slate-500">Values are stored in the database and used live across the public website.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="contact_phone">Contact phone</label>
                  <input id="contact_phone" className="input" value={settingsForm.contact_phone} onChange={(event) => setSettingsForm({ ...settingsForm, contact_phone: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="contact_email">Contact email</label>
                  <input id="contact_email" type="email" className="input" value={settingsForm.contact_email} onChange={(event) => setSettingsForm({ ...settingsForm, contact_email: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="upi_id">UPI ID</label>
                  <input id="upi_id" className="input" value={settingsForm.upi_id} onChange={(event) => setSettingsForm({ ...settingsForm, upi_id: event.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="upi_number">UPI mobile number</label>
                  <input id="upi_number" className="input" value={settingsForm.upi_number} onChange={(event) => setSettingsForm({ ...settingsForm, upi_number: event.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="upi_payee_name">UPI payee name</label>
                  <input id="upi_payee_name" className="input" value={settingsForm.upi_payee_name} onChange={(event) => setSettingsForm({ ...settingsForm, upi_payee_name: event.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="office_address">Office address</label>
                  <textarea id="office_address" rows={2} className="input resize-y" value={settingsForm.office_address} onChange={(event) => setSettingsForm({ ...settingsForm, office_address: event.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="company_tagline">Company tagline</label>
                  <input id="company_tagline" className="input" value={settingsForm.company_tagline} onChange={(event) => setSettingsForm({ ...settingsForm, company_tagline: event.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="hero_badge">Homepage hero badge</label>
                  <input id="hero_badge" className="input" value={settingsForm.hero_badge} onChange={(event) => setSettingsForm({ ...settingsForm, hero_badge: event.target.value })} />
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] font-semibold text-amber-900">
                <ShieldCheck className="h-4 w-4 shrink-0" /> Payments stay pending until an administrator manually verifies the UTR. This screen never marks a payment paid automatically.
              </div>

              <button type="submit" className="btn-primary !px-5 !py-2 text-xs">
                <Check className="h-4 w-4" /> Save &amp; apply settings
              </button>
            </form>
          )}

          {/* Invoice / company settings */}
          {activeTab === 'invoices' && (
            <form onSubmit={handleUpdateInvoiceSettings} className="surface max-w-4xl space-y-6 p-5 sm:p-7">
              <div>
                <h2 className="text-sm font-black text-brand-900">Invoice &amp; company details</h2>
                <p className="mt-1 text-[11px] text-slate-500">Printed on newly generated invoices. Existing invoices keep the snapshot taken when they were created.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="invoice_company_name">Company name on invoice</label>
                  <input id="invoice_company_name" className="input" value={invoiceForm.invoice_company_name} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_name: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="invoice_company_address">Business address</label>
                  <textarea id="invoice_company_address" rows={2} className="input resize-y" value={invoiceForm.invoice_company_address} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_address: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_company_email">Official email</label>
                  <input id="invoice_company_email" type="email" className="input" value={invoiceForm.invoice_company_email} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_email: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_company_phone">Phone number</label>
                  <input id="invoice_company_phone" className="input" value={invoiceForm.invoice_company_phone} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_phone: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_company_website">Website</label>
                  <input id="invoice_company_website" className="input" value={invoiceForm.invoice_company_website} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_website: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_gst_number">GST number (optional)</label>
                  <input id="invoice_gst_number" className="input" value={invoiceForm.invoice_gst_number} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_gst_number: e.target.value })} placeholder="Leave blank if not applicable" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="invoice_company_logo">Company logo</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <img
                      src={!invoiceForm.invoice_company_logo || invoiceForm.invoice_company_logo === '/brand/s3prz-logo.png' ? defaultInvoiceLogo : invoiceForm.invoice_company_logo}
                      alt="Invoice logo preview"
                      className="h-11 w-auto max-w-[150px] rounded border border-slate-200 bg-white object-contain p-1"
                    />
                    <input id="invoice_company_logo" className="input flex-1" value={invoiceForm.invoice_company_logo} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_company_logo: e.target.value })} placeholder="/brand/s3prz-logo.png" />
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50">
                      {invoiceLogoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
                      Upload logo
                      <input type="file" accept="image/*" className="hidden" onChange={handleInvoiceLogoUpload} disabled={invoiceLogoBusy} />
                    </label>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">PNG or JPG. Keep the default path to use the existing S3PRZ logo.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="invoice_footer_message">Invoice footer message</label>
                  <textarea id="invoice_footer_message" rows={2} className="input resize-y" value={invoiceForm.invoice_footer_message} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_footer_message: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_number_prefix">Invoice number prefix</label>
                  <input id="invoice_number_prefix" className="input" value={invoiceForm.invoice_number_prefix} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_number_prefix: e.target.value })} placeholder="INV" />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_tax_name">Tax label</label>
                  <input id="invoice_tax_name" className="input" value={invoiceForm.invoice_tax_name} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_tax_name: e.target.value })} placeholder="GST" />
                </div>
                <div>
                  <label className="label" htmlFor="invoice_tax_enabled">Tax configuration</label>
                  <select id="invoice_tax_enabled" className="input" value={invoiceForm.invoice_tax_enabled} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_tax_enabled: e.target.value })}>
                    <option value="0">Not applicable</option>
                    <option value="1">Include tax on new invoices</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="invoice_tax_percent">Tax percent</label>
                  <input id="invoice_tax_percent" type="number" min="0" max="100" step="0.01" className="input" value={invoiceForm.invoice_tax_percent} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_tax_percent: e.target.value })} />
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3 text-[11px] font-semibold text-brand-800">
                <ShieldCheck className="h-4 w-4 shrink-0" /> Enter GST or tax details only if officially applicable. Tax is calculated inclusively, so the grand total always matches the amount the student actually paid.
              </div>

              <button type="submit" className="btn-primary !px-5 !py-2 text-xs">
                <Check className="h-4 w-4" /> Save invoice settings
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className={`fixed right-4 top-4 z-[90] flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl animate-fadeIn ${
          toast.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="leading-5">{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} className="ml-1 opacity-60 hover:opacity-100" aria-label="Dismiss notification"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      {editorState.open && (
        <ProjectEditor
          project={editorState.project}
          categories={categories}
          onClose={() => setEditorState({ open: false, project: null })}
          onSaved={handleEditorSaved}
        />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        requireReason={confirmState.requireReason}
        onCancel={closeConfirm}
        onConfirm={runConfirmedAction}
      />
    </div>
  );
};

export default AdminDashboard;
