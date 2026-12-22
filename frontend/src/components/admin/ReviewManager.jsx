import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Calendar, CheckCircle2, Clock, Eye, Loader2,
  Mail, MessageSquareQuote, RotateCcw, Search, Trash2,
  X, XCircle,
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import ConfirmDialog from './ConfirmDialog';
import StarRating from '../StarRating';

const EMPTY_STATS = { total: 0, pending: 0, approved: 0, rejected: 0 };

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const ReviewStatusBadge = ({ status }) => {
  const styles = {
    pending: 'bg-orange-50 text-orange-700 ring-orange-200',
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  };
  const icons = { pending: Clock, approved: CheckCircle2, rejected: XCircle };
  const Icon = icons[status] || Clock;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ring-1 ring-inset ${styles[status] || 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
      <Icon className="h-3 w-3" /> {status || '—'}
    </span>
  );
};

const StatTile = ({ title, value, subtitle, icon: Icon, tone }) => (
  <div className="surface p-4">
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

/**
 * Self-contained admin moderation screen for student reviews. Every action
 * calls the admin-protected API and recalculates the public rating server-side.
 */
const ReviewManager = ({ notify, onStatsRefresh }) => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false });
  const [viewReview, setViewReview] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await adminAPI.getReviews({ status, search: debouncedSearch });
      if (response.data?.success) {
        setReviews(response.data.reviews || []);
        setStats(response.data.stats || EMPTY_STATS);
      } else {
        throw new Error(response.data?.message || 'Unable to load student reviews.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load student reviews.');
    } finally {
      setLoading(false);
    }
  }, [status, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  const closeConfirm = () => setConfirmState({ open: false });

  const runConfirmedAction = async (reason) => {
    const action = confirmState;
    closeConfirm();
    try {
      let response;
      if (action.type === 'approve') response = await adminAPI.approveReview(action.id);
      else if (action.type === 'reject') response = await adminAPI.rejectReview(action.id, reason);
      else if (action.type === 'delete') response = await adminAPI.deleteReview(action.id);
      notify(response?.data?.message || 'Review updated.');
      await Promise.all([load(), onStatsRefresh?.()]);
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to complete this action.', 'error');
    }
  };

  const handleView = async (id) => {
    try {
      const response = await adminAPI.getReview(id);
      setViewReview(response.data?.review || reviews.find((item) => item.id === id) || null);
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to open this review.', 'error');
    }
  };

  const filters = [
    { id: 'all', label: 'All reviews', count: stats.total },
    { id: 'pending', label: 'Pending', count: stats.pending },
    { id: 'approved', label: 'Approved', count: stats.approved },
    { id: 'rejected', label: 'Rejected', count: stats.rejected },
  ];

  return (
    <div className="space-y-5">
      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile title="Total reviews" value={stats.total} subtitle="All submitted feedback" icon={MessageSquareQuote} tone="bg-blue-50 text-blue-600" />
        <StatTile title="Pending" value={stats.pending} subtitle="Awaiting your decision" icon={Clock} tone="bg-orange-50 text-orange-600" />
        <StatTile title="Approved" value={stats.approved} subtitle="Visible on project pages" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
        <StatTile title="Rejected" value={stats.rejected} subtitle="Kept for admin records" icon={XCircle} tone="bg-rose-50 text-rose-600" />
      </div>

      {/* Search + filters */}
      <div className="surface flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student name, email or project..."
            className="input !py-2 pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatus(filter.id)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                status === filter.id
                  ? 'bg-accent-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filter.label} <span className="opacity-75">({filter.count})</span>
            </button>
          ))}
          <button type="button" onClick={load} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-accent-700 hover:underline" title="Refresh reviews">
            <RotateCcw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
          <button type="button" onClick={load} className="font-black underline">Retry</button>
        </div>
      )}

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Star rating</th>
                <th className="px-4 py-3">Review / feedback</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="px-4 py-16 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-accent-600" /><span className="mt-2 block text-[11px] font-semibold text-slate-400">Loading student reviews...</span></td></tr>
              ) : reviews.length === 0 ? (
                <tr><td colSpan="7" className="px-4 py-16 text-center">
                  <MessageSquareQuote className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-bold text-brand-900">No reviews found</p>
                  <p className="mt-1 text-[11px] text-slate-500">Try a different filter or search term.</p>
                </td></tr>
              ) : reviews.map((review) => (
                <tr key={review.id} className={review.status === 'pending' ? 'bg-orange-50/30 hover:bg-orange-50/60' : 'hover:bg-slate-50/60'}>
                  <td className="px-4 py-3">
                    <span className="block font-bold text-brand-900">{review.student_name}</span>
                    <span className="block text-[10px] text-slate-400">{review.student_email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-[10px] font-bold text-accent-700">{review.project_code || ''}</span>
                    <span className="block max-w-[210px] truncate text-slate-700" title={review.project_title}>{review.project_title}</span>
                  </td>
                  <td className="px-4 py-3"><StarRating value={review.rating} size="sm" /></td>
                  <td className="px-4 py-3">
                    <p className="line-clamp-3 max-w-[320px] leading-5 text-slate-600">{review.feedback}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-400" /> {formatDate(review.created_at)}</span>
                  </td>
                  <td className="px-4 py-3"><ReviewStatusBadge status={review.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => handleView(review.id)} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100" title="View review" aria-label="View review">
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {review.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => setConfirmState({
                            open: true, type: 'approve', id: review.id,
                            title: 'Approve this review?',
                            message: `“${review.student_name}” review for ${review.project_title} will become publicly visible, and the project's rating will be recalculated.`,
                            confirmLabel: 'Approve review', tone: 'success',
                          })}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                      )}
                      {review.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => setConfirmState({
                            open: true, type: 'reject', id: review.id,
                            title: 'Reject this review?',
                            message: `This review will stay in your records but will be hidden from the public website. You may add a note for the student.`,
                            confirmLabel: 'Reject review',
                            reasonLabel: 'Note for the student (required)',
                            reasonPlaceholder: 'Explain why this review was rejected...',
                          })}
                          className="rounded-lg bg-orange-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-orange-700"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmState({
                          open: true, type: 'delete', id: review.id,
                          title: 'Delete this review permanently?',
                          message: `The review by ${review.student_name} will be removed from the database and cannot be recovered. The project rating will be recalculated.`,
                          confirmLabel: 'Delete review',
                        })}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete review" aria-label="Delete review"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View review modal */}
      {viewReview && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-brand-950/70 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <h3 className="text-sm font-black text-brand-900">Review details</h3>
                <p className="mt-0.5 text-[10px] text-slate-500">Submitted {formatDate(viewReview.created_at)}</p>
              </div>
              <button type="button" onClick={() => setViewReview(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close review details">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Student</p>
                  <p className="mt-1 font-bold text-brand-900">{viewReview.student_name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500"><Mail className="h-3 w-3" /> {viewReview.student_email}</p>
                  {viewReview.student_phone && <p className="mt-0.5 text-[10px] text-slate-500">Phone: {viewReview.student_phone}</p>}
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Project</p>
                  <p className="mt-1 font-bold text-brand-900">{viewReview.project_title}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-accent-700">{viewReview.project_code}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StarRating value={viewReview.rating} size="md" />
                <ReviewStatusBadge status={viewReview.status} />
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Feedback</p>
                <p className="mt-2 whitespace-pre-line leading-6 text-slate-700">{viewReview.feedback}</p>
              </div>
              {viewReview.admin_note && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">
                  <strong className="text-brand-900">Admin note:</strong> {viewReview.admin_note}
                </div>
              )}
              {viewReview.reviewed_by_name && viewReview.reviewed_at && (
                <p className="text-[10px] text-slate-400">
                  Reviewed by {viewReview.reviewed_by_name} on {formatDate(viewReview.reviewed_at)}
                </p>
              )}
              <div className="flex justify-end">
                <button type="button" onClick={() => setViewReview(null)} className="btn-outline !py-2 text-xs">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        requireReason={confirmState.type === 'reject'}
        reasonLabel={confirmState.reasonLabel}
        reasonPlaceholder={confirmState.reasonPlaceholder}
        onCancel={closeConfirm}
        onConfirm={runConfirmedAction}
      />
    </div>
  );
};

export default ReviewManager;
