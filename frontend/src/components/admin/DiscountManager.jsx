import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../../services/api';
import ConfirmDialog from './ConfirmDialog';
import {
  AlertCircle, Calendar, Check, CheckCircle2, Clock, Edit3, Filter,
  Layers3, Loader2, Percent, Plus, RotateCcw, Search, Tag, Trash2,
  Users, X, XCircle, IndianRupee, Sparkles,
} from 'lucide-react';

const toDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInput(date);
};

const emptyForm = () => ({
  name: '',
  description: '',
  type: 'percentage',
  value: '',
  start_date: toDateInput(new Date()),
  end_date: addDays(30),
  status: 'active',
  scope: 'all',
  priority: 0,
  project_ids: [],
  category_ids: [],
  domain_slugs: [],
});

const SCOPES = [
  {
    id: 'all',
    label: 'All projects',
    hint: 'Apply to the entire catalogue',
    icon: Sparkles,
  },
  {
    id: 'projects',
    label: 'Selected projects',
    hint: 'Pick individual projects',
    icon: Layers3,
  },
  {
    id: 'categories',
    label: 'Categories / domains',
    hint: 'Apply by category or domain',
    icon: Tag,
  },
  {
    id: 'combined',
    label: 'Combined selection',
    hint: 'Categories + individual projects',
    icon: Users,
  },
];

const rupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const discountLabel = (discount) => {
  if (!discount) return '—';
  if (discount.type === 'fixed') return `₹${Number(discount.value).toLocaleString('en-IN')} off`;
  return `${Number(discount.value)}% off`;
};

const StatusBadge = ({ status }) => {
  const tones = {
    active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    scheduled: 'bg-amber-50 text-amber-700 ring-amber-200',
    expired: 'bg-rose-50 text-rose-700 ring-rose-200',
    inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  };
  const icons = {
    active: CheckCircle2,
    scheduled: Clock,
    expired: XCircle,
    inactive: X,
  };
  const Icon = icons[status] || Clock;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black capitalize ring-1 ring-inset ${tones[status] || tones.inactive}`}>
      <Icon className="h-3 w-3" /> {status || 'unknown'}
    </span>
  );
};

const SummaryCard = ({ title, value, subtitle, icon: Icon, tone }) => (
  <div className="surface p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <span className={`rounded-xl p-2.5 ${tone}`}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-black tracking-tight text-brand-900">{value}</p>
        <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p>
      </div>
    </div>
  </div>
);

const DiscountManager = ({ notify }) => {
  const [discounts, setDiscounts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [options, setOptions] = useState({ projects: [], categories: [], domains: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [projectQuery, setProjectQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [previewResult, setPreviewResult] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, discount: null });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listResponse, optionsResponse] = await Promise.all([
        adminAPI.getDiscounts(),
        adminAPI.getDiscountOptions(),
      ]);
      if (listResponse.data?.success) {
        setDiscounts(listResponse.data.discounts || []);
        setSummary(listResponse.data.summary || null);
      }
      if (optionsResponse.data?.success) setOptions(optionsResponse.data.options || {});
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load discount campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Matches the effect-based data loading pattern used by the other admin managers.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const buildPayload = useCallback((source = form) => {
    const value = Number(source.value);
    if (!source.name.trim() || !Number.isFinite(value) || value <= 0
        || !source.start_date || !source.end_date) return null;
    return {
      name: source.name.trim(),
      description: source.description.trim(),
      type: source.type,
      value,
      start_date: source.start_date,
      end_date: source.end_date,
      status: source.status,
      scope: source.scope,
      priority: Number(source.priority) || 0,
      project_ids: source.project_ids,
      category_ids: source.category_ids,
      domain_slugs: source.domain_slugs,
    };
  }, [form]);

  const currentPayload = modalOpen ? buildPayload() : null;
  const payloadKey = currentPayload ? JSON.stringify(currentPayload) : '';
  const previewReady = Boolean(currentPayload)
    && currentPayload.end_date >= currentPayload.start_date
    && (currentPayload.scope !== 'projects' && currentPayload.scope !== 'combined'
      || currentPayload.project_ids.length > 0)
    && (currentPayload.scope !== 'categories' && currentPayload.scope !== 'combined'
      || currentPayload.category_ids.length > 0 || currentPayload.domain_slugs.length > 0);

  // Preview state is keyed to the exact form payload. Stale results are simply
  // ignored/derived away, so the effect never needs to reset state up front.
  const preview = previewReady && previewResult?.key === payloadKey ? previewResult.preview : null;
  const isPreviewLoading = previewReady && !preview;

  useEffect(() => {
    if (!previewReady) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      const payload = buildPayload();
      const key = JSON.stringify(payload);
      try {
        const response = await adminAPI.previewDiscount(payload);
        if (active) setPreviewResult({ key, preview: response.data?.preview || null });
      } catch {
        if (active) setPreviewResult({ key, preview: null });
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [form, previewReady, buildPayload, payloadKey]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = discounts.filter((discount) => {
      if (needle && !`${discount.name} ${discount.description || ''}`.toLowerCase().includes(needle)) return false;
      if (statusFilter !== 'all' && discount.computed_status !== statusFilter) return false;
      if (typeFilter !== 'all' && discount.type !== typeFilter) return false;
      if (scopeFilter === 'all_projects' && discount.scope !== 'all') return false;
      if (scopeFilter !== 'all' && scopeFilter !== 'all_projects' && discount.scope !== scopeFilter) return false;
      return true;
    });

    const sorters = {
      newest: (a, b) => b.id - a.id,
      oldest: (a, b) => a.id - b.id,
      name: (a, b) => a.name.localeCompare(b.name),
      value: (a, b) => b.value - a.value,
      affected: (a, b) => b.affected_count - a.affected_count,
    };
    return [...list].sort(sorters[sortBy] || sorters.newest);
  }, [discounts, query, statusFilter, typeFilter, scopeFilter, sortBy]);

  const categoryNames = useMemo(() => new Map((options.categories || []).map((item) => [item.id, item.name])), [options]);
  const domainNames = useMemo(() => new Map((options.domains || []).map((item) => [item.slug, item.short || item.name])), [options]);

  const scopeSummary = useCallback((discount) => {
    if (!discount) return '—';
    if (discount.scope === 'all') return 'All projects';
    if (discount.scope === 'projects') return `${discount.project_ids.length} selected project${discount.project_ids.length === 1 ? '' : 's'}`;

    const groups = [
      ...discount.category_ids.map((id) => categoryNames.get(id) || `Category #${id}`),
      ...discount.domain_slugs.map((slug) => domainNames.get(slug) || slug),
    ];
    if (discount.scope === 'categories') {
      return groups.length ? groups.slice(0, 2).join(', ') + (groups.length > 2 ? ` +${groups.length - 2}` : '') : 'No group selected';
    }
    return `${groups.length} group${groups.length === 1 ? '' : 's'} + ${discount.project_ids.length} project${discount.project_ids.length === 1 ? '' : 's'}`;
  }, [categoryNames, domainNames]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setProjectQuery('');
    setFormError('');
    setPreviewResult(null);
    setModalOpen(true);
  };

  const openEdit = (discount) => {
    setEditing(discount);
    setForm({
      name: discount.name || '',
      description: discount.description || '',
      type: discount.type || 'percentage',
      value: String(discount.value ?? ''),
      start_date: discount.start_date || '',
      end_date: discount.end_date || '',
      status: discount.status || 'active',
      scope: discount.scope || 'all',
      priority: Number(discount.priority) || 0,
      project_ids: [...(discount.project_ids || [])],
      category_ids: [...(discount.category_ids || [])],
      domain_slugs: [...(discount.domain_slugs || [])],
    });
    setProjectQuery('');
    setFormError('');
    setPreviewResult(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFormError('');
  };

  const toggleInList = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const payload = buildPayload();
    if (!payload) {
      setFormError('Enter a name, a positive value and valid start/end dates.');
      return;
    }
    if (payload.end_date < payload.start_date) {
      setFormError('End date must be on or after the start date.');
      return;
    }
    if ((payload.scope === 'projects' || payload.scope === 'combined') && payload.project_ids.length === 0) {
      setFormError('Select at least one project.');
      return;
    }
    if ((payload.scope === 'categories' || payload.scope === 'combined')
        && payload.category_ids.length === 0 && payload.domain_slugs.length === 0) {
      setFormError('Select at least one category or domain.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const response = editing
        ? await adminAPI.updateDiscount(editing.id, payload)
        : await adminAPI.createDiscount(payload);
      notify(response.data?.message || (editing ? 'Discount updated.' : 'Discount created.'));
      closeModal();
      await load();
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || 'Unable to save this discount.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (discount) => {
    setBusyId(discount.id);
    try {
      const next = discount.status === 'active' ? 'inactive' : 'active';
      const response = await adminAPI.setDiscountStatus(discount.id, next);
      notify(response.data?.message || 'Discount status updated.');
      await load();
    } catch (requestError) {
      notify(requestError.response?.data?.message || 'Unable to change discount status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    const discount = confirmState.discount;
    setConfirmState({ open: false, discount: null });
    if (!discount) return;
    setBusyId(discount.id);
    try {
      const response = await adminAPI.deleteDiscount(discount.id);
      notify(response.data?.message || 'Discount deleted.');
      await load();
    } catch (requestError) {
      notify(requestError.response?.data?.message || 'Unable to delete discount.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const previewTotals = useMemo(() => (preview?.items || []).reduce((acc, item) => ({
    original: acc.original + Number(item.original_price || 0),
    savings: acc.savings + Number(item.discount_amount || 0),
    final: acc.final + Number(item.final_price || 0),
  }), { original: 0, savings: 0, final: 0 }), [preview]);

  const visibleProjects = useMemo(() => {
    const needle = projectQuery.trim().toLowerCase();
    return (options.projects || []).filter((project) => !needle
      || `${project.project_code} ${project.title} ${project.category_name || ''}`.toLowerCase().includes(needle));
  }, [options, projectQuery]);

  if (loading && discounts.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent-600" />
        <p className="text-xs font-semibold text-slate-500">Loading discount campaigns...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700">
            <RotateCcw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total discounts" value={summary?.total ?? discounts.length} subtitle="All campaigns created" icon={Tag} tone="bg-violet-50 text-violet-600" />
        <SummaryCard title="Active discounts" value={summary?.active ?? 0} subtitle="Live on the website right now" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
        <SummaryCard title="Scheduled discounts" value={summary?.scheduled ?? 0} subtitle="Waiting for their start date" icon={Clock} tone="bg-amber-50 text-amber-600" />
        <SummaryCard title="Expired discounts" value={summary?.expired ?? 0} subtitle="Past the end date" icon={XCircle} tone="bg-rose-50 text-rose-600" />
      </div>

      <section className="surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-black text-brand-900">Discount campaigns</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Create offers, track validity and manage which projects they affect.</p>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary !px-4 !py-2 text-xs">
            <Plus className="h-4 w-4" /> Create discount
          </button>
        </div>

        <div className="grid gap-2 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search discounts..."
              className="input !py-2 pl-9 text-xs"
            />
          </div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="input !py-2 text-xs">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="scheduled">Scheduled</option>
            <option value="expired">Expired</option>
            <option value="inactive">Inactive</option>
          </select>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="input !py-2 text-xs">
            <option value="all">All types</option>
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed amount</option>
          </select>
          <select value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value)} className="input !py-2 text-xs">
            <option value="all">All scopes</option>
            <option value="all_projects">All projects</option>
            <option value="projects">Selected projects</option>
            <option value="categories">Categories / domains</option>
            <option value="combined">Combined</option>
          </select>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="input !py-2 text-xs">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
            <option value="value">Highest value</option>
            <option value="affected">Most projects</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
            <Filter className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-black text-brand-900">No discounts found</p>
            <p className="max-w-sm text-xs text-slate-500">
              {discounts.length === 0 ? 'Create your first campaign to start offering special prices.' : 'Try changing the search or filters.'}
            </p>
            {discounts.length === 0 && <button type="button" onClick={openCreate} className="btn-primary mt-2 !px-4 !py-2 text-xs"><Plus className="h-4 w-4" /> Create discount</button>}
          </div>
        ) : (
          <>
            {/* Desktop / tablet table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Campaign</th>
                    <th className="px-4 py-3">Offer</th>
                    <th className="px-4 py-3">Applies to</th>
                    <th className="px-4 py-3">Projects</th>
                    <th className="px-4 py-3">Validity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((discount) => (
                    <tr key={discount.id} className="hover:bg-slate-50/60">
                      <td className="max-w-[240px] px-4 py-3">
                        <span className="block truncate font-black text-brand-900">{discount.name}</span>
                        {discount.description && <span className="mt-0.5 block truncate text-[10px] text-slate-400">{discount.description}</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-accent-50 px-2 py-1 font-black text-accent-700">
                          <Percent className="h-3 w-3" /> {discountLabel(discount)}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-600">{scopeSummary(discount)}</td>
                      <td className="px-4 py-3 font-bold text-brand-900">{discount.affected_count}</td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-400" /> {formatDate(discount.start_date)} – {formatDate(discount.end_date)}</span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={discount.computed_status} /></td>
                      <td className="px-4 py-3 text-slate-600">{discount.usage_count > 0 ? `${discount.usage_count} order${discount.usage_count === 1 ? '' : 's'}` : '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openEdit(discount)} title="Edit discount" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-800"><Edit3 className="h-4 w-4" /></button>
                          <button
                            type="button"
                            disabled={busyId === discount.id}
                            onClick={() => handleToggle(discount)}
                            title={discount.status === 'active' ? 'Deactivate' : 'Activate'}
                            className={`rounded-lg p-1.5 hover:bg-slate-100 disabled:opacity-50 ${discount.status === 'active' ? 'text-amber-600' : 'text-emerald-600'}`}
                          >
                            {busyId === discount.id ? <Loader2 className="h-4 w-4 animate-spin" /> : discount.status === 'active' ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                          </button>
                          <button type="button" onClick={() => setConfirmState({ open: true, discount })} title="Delete discount" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((discount) => (
                <div key={discount.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-brand-900">{discount.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{discountLabel(discount)} · {scopeSummary(discount)}</p>
                    </div>
                    <StatusBadge status={discount.computed_status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                    <p><span className="font-bold text-brand-900">{discount.affected_count}</span> projects affected</p>
                    <p><span className="font-bold text-brand-900">{discount.usage_count}</span> orders applied</p>
                    <p className="col-span-2">{formatDate(discount.start_date)} – {formatDate(discount.end_date)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openEdit(discount)} className="btn-outline flex-1 !py-2 text-[11px]"><Edit3 className="h-3.5 w-3.5" /> Edit</button>
                    <button type="button" onClick={() => handleToggle(discount)} disabled={busyId === discount.id} className="btn-outline flex-1 !py-2 text-[11px]">
                      {discount.status === 'active' ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      {discount.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" onClick={() => setConfirmState({ open: true, discount })} className="rounded-xl bg-rose-50 px-3 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Create / edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[85] flex items-start justify-center overflow-y-auto bg-brand-950/70 p-3 backdrop-blur-sm sm:p-6 animate-fadeIn">
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-black text-brand-900">{editing ? 'Edit discount campaign' : 'Create discount campaign'}</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">Prices are calculated on the server. This preview is for planning only.</p>
              </div>
              <button type="button" onClick={closeModal} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleSave}>
              <div className="grid max-h-[72vh] gap-5 overflow-y-auto p-5 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="space-y-4">
                  <div>
                    <label className="label" htmlFor="discount_name">Discount name *</label>
                    <input id="discount_name" className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Deepavali 50% Off" maxLength={150} />
                  </div>
                  <div>
                    <label className="label" htmlFor="discount_description">Description (optional)</label>
                    <textarea id="discount_description" rows={2} className="input resize-none" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Shown internally and on the applied-offer note" />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="discount_type">Discount type *</label>
                      <select id="discount_type" className="input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed amount (₹)</option>
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor="discount_value">Value *</label>
                      <input id="discount_value" type="number" min="0.01" max={form.type === 'percentage' ? 100 : undefined} step="0.01" className="input" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} placeholder={form.type === 'percentage' ? '50' : '500'} />
                    </div>
                    <div>
                      <label className="label" htmlFor="discount_start">Start date *</label>
                      <input id="discount_start" type="date" className="input" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} />
                    </div>
                    <div>
                      <label className="label" htmlFor="discount_end">End date *</label>
                      <input id="discount_end" type="date" className="input" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} />
                    </div>
                    <div>
                      <label className="label" htmlFor="discount_status">Manual status</label>
                      <select id="discount_status" className="input" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                        <option value="active">Active (allow when dates match)</option>
                        <option value="inactive">Inactive (pause immediately)</option>
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor="discount_priority">Priority</label>
                      <input id="discount_priority" type="number" min="-999" max="999" className="input" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} />
                      <p className="mt-1 text-[10px] text-slate-400">Higher value wins when two offers save the same amount.</p>
                    </div>
                  </div>

                  <div>
                    <p className="label mb-2">Apply this discount to *</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {SCOPES.map((scope) => {
                        const Icon = scope.icon;
                        const selected = form.scope === scope.id;
                        return (
                          <button
                            key={scope.id}
                            type="button"
                            onClick={() => setForm({ ...form, scope: scope.id })}
                            className={`flex items-start gap-2 rounded-xl border p-3 text-left transition-colors ${selected ? 'border-accent-500 bg-accent-50 ring-1 ring-accent-300' : 'border-slate-200 hover:border-accent-300'}`}
                          >
                            <Icon className={`mt-0.5 h-4 w-4 ${selected ? 'text-accent-600' : 'text-slate-400'}`} />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[11px] font-black text-brand-900">{scope.label}</span>
                              <span className="block text-[10px] text-slate-500">{scope.hint}</span>
                            </span>
                            {selected && <Check className="h-4 w-4 text-accent-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(form.scope === 'projects' || form.scope === 'combined') && (
                    <div className="rounded-xl border border-slate-200 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-black text-brand-900">Individual projects</p>
                        <span className="text-[10px] font-bold text-accent-700">{form.project_ids.length} selected</span>
                      </div>
                      <div className="relative mt-2">
                        <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input value={projectQuery} onChange={(event) => setProjectQuery(event.target.value)} placeholder="Find a project..." className="input !py-1.5 pl-8 text-[11px]" />
                      </div>
                      <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
                        {visibleProjects.length === 0 && <p className="py-3 text-center text-[11px] text-slate-400">No projects match your search.</p>}
                        {visibleProjects.map((project) => {
                          const checked = form.project_ids.includes(project.id);
                          return (
                            <label key={project.id} className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${checked ? 'bg-accent-50' : 'hover:bg-slate-50'}`}>
                              <input type="checkbox" checked={checked} onChange={() => toggleInList('project_ids', project.id)} className="h-3.5 w-3.5 accent-orange-600" />
                              <span className="w-14 shrink-0 font-mono font-bold text-brand-700">{project.project_code}</span>
                              <span className="min-w-0 flex-1 truncate text-slate-600">{project.title}</span>
                              <span className="shrink-0 font-bold text-brand-900">{rupees(project.original_price)}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(form.scope === 'categories' || form.scope === 'combined') && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 p-3">
                        <p className="text-[11px] font-black text-brand-900">Categories</p>
                        <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
                          {(options.categories || []).map((category) => {
                            const checked = form.category_ids.includes(category.id);
                            return (
                              <label key={category.id} className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${checked ? 'bg-accent-50' : 'hover:bg-slate-50'}`}>
                                <input type="checkbox" checked={checked} onChange={() => toggleInList('category_ids', category.id)} className="h-3.5 w-3.5 accent-orange-600" />
                                <span className="min-w-0 flex-1 truncate text-slate-600">{category.name}</span>
                                <span className="shrink-0 text-[10px] text-slate-400">{category.project_count}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 p-3">
                        <p className="text-[11px] font-black text-brand-900">Domains</p>
                        <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
                          {(options.domains || []).map((domain) => {
                            const checked = form.domain_slugs.includes(domain.slug);
                            return (
                              <label key={domain.slug} className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${checked ? 'bg-accent-50' : 'hover:bg-slate-50'}`}>
                                <input type="checkbox" checked={checked} onChange={() => toggleInList('domain_slugs', domain.slug)} className="h-3.5 w-3.5 accent-orange-600" />
                                <span className="min-w-0 flex-1 truncate text-slate-600">{domain.short || domain.name}</span>
                                <span className="shrink-0 text-[10px] text-slate-400">{domain.project_count}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Live preview */}
                <div className="space-y-3">
                  <div className="rounded-2xl border border-accent-200 bg-accent-50/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-black uppercase tracking-wider text-accent-800">Live price preview</p>
                      {isPreviewLoading ? <Loader2 className="h-4 w-4 animate-spin text-accent-600" /> : preview && <StatusBadge status={preview.status} />}
                    </div>
                    {!previewReady ? (
                      <p className="mt-3 text-[11px] leading-5 text-accent-900/70">Complete the name, value, dates and scope to see the exact effect on selected projects.</p>
                    ) : !preview ? (
                      <p className="mt-3 text-[11px] text-accent-900/70">Preparing preview...</p>
                    ) : (
                      <>
                        <p className="mt-3 text-xl font-black text-brand-900">{preview.affected_count} project{preview.affected_count === 1 ? '' : 's'} affected</p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-white/80 p-2.5">
                            <p className="text-[9px] font-bold uppercase text-slate-400">Original total</p>
                            <p className="text-sm font-black text-slate-500 line-through">{rupees(previewTotals.original)}</p>
                          </div>
                          <div className="rounded-xl bg-white/80 p-2.5">
                            <p className="text-[9px] font-bold uppercase text-slate-400">Savings</p>
                            <p className="text-sm font-black text-emerald-700">− {rupees(previewTotals.savings)}</p>
                          </div>
                          <div className="col-span-2 rounded-xl bg-brand-900 p-3">
                            <p className="text-[9px] font-bold uppercase text-slate-400">Final payable total</p>
                            <p className="text-2xl font-black text-accent-400">{rupees(previewTotals.final)}</p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {preview?.items?.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 p-3">
                      <p className="text-[11px] font-black text-brand-900">Per-project effect</p>
                      <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                        {preview.items.slice(0, 12).map((item) => (
                          <div key={item.id} className="rounded-lg bg-slate-50 p-2.5">
                            <p className="truncate text-[11px] font-bold text-brand-900">{item.project_code} · {item.title}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                              <span className="text-slate-400 line-through">{rupees(item.original_price)}</span>
                              <span className="font-black text-brand-900">→ {rupees(item.final_price)}</span>
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-black text-emerald-700">Save {rupees(item.discount_amount)}</span>
                            </div>
                          </div>
                        ))}
                        {preview.items.length > 12 && <p className="text-center text-[10px] text-slate-400">+ {preview.items.length - 12} more projects</p>}
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
                    <IndianRupee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-600" />
                    <span>Percentage offers use <strong>original price × value ÷ 100</strong>. Fixed offers subtract a flat amount. Prices never fall below ₹0. Only one best offer applies per order.</span>
                  </div>
                </div>
              </div>

              {formError && (
                <div className="mx-5 mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
                  <AlertCircle className="h-4 w-4" /> {formError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
                <button type="button" onClick={closeModal} className="btn-outline !px-4 !py-2 text-xs">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary !px-5 !py-2 text-xs disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {editing ? 'Save changes' : 'Create discount'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title="Delete discount campaign?"
        message={`"${confirmState.discount?.name || ''}" will be removed from future purchases. Orders that already used it keep their original price snapshot.`}
        confirmLabel="Delete discount"
        onCancel={() => setConfirmState({ open: false, discount: null })}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default DiscountManager;
