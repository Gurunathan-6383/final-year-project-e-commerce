import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, MessageSquareQuote, RotateCcw } from 'lucide-react';
import { reviewsAPI } from '../services/api';
import { getSampleReviews, summarizeReviews } from '../data/sampleReviews';
import StarRating from './StarRating';
const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
const ReviewCard = ({ review }) => (
  <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-700 to-accent-500 text-sm font-black text-white">
        {String(review.student_name || 'S').charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-black text-brand-900">{review.student_name}</p>
        <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
          {formatDate(review.date || review.created_at)}
        </p>
      </div>
    </div>
    <div className="mt-3"><StarRating value={review.rating} size="sm" /></div>
    <p className="mt-3 flex-1 whitespace-pre-line text-xs leading-6 text-slate-600">“{review.feedback}”</p>
  </article>
);
const ProjectReviews = ({ identifier }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sampleReviews = useMemo(() => getSampleReviews(identifier), [identifier]);
  const allReviews = useMemo(() => {
    const approved = (data?.reviews || []).map((review) => ({
      ...review,
      date: review.created_at,
    }));
    return [...sampleReviews, ...approved];
  }, [sampleReviews, data]);
  const { average, total, breakdown } = useMemo(
    () => summarizeReviews(allReviews),
    [allReviews]
  );
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await reviewsAPI.getPublic(identifier);
      if (response.data?.success) {
        setData(response.data);
      } else {
        throw new Error(response.data?.message || 'Unable to load reviews.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load reviews right now.');
    } finally {
      setLoading(false);
    }
  }, [identifier]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-7">
      {/* Rating summary — calculated from every displayed review */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-amber-50/80 via-white to-white">
        <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
          <div className="flex flex-col items-center justify-center rounded-xl border border-amber-100 bg-white px-6 py-5 text-center shadow-sm sm:min-w-[190px]">
            <p className="text-4xl font-black leading-none text-brand-900">
              {Number(average || 0).toFixed(1)}
            </p>
            <StarRating value={average} size="md" className="mt-2" />
            <p className="mt-2 text-[11px] font-bold text-slate-500">
              {total} student {total === 1 ? 'review' : 'reviews'}
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">Rating breakdown</p>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Number(breakdown[star] || 0);
              const percent = total ? Math.round((count / total) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-[11px]">
                  <span className="flex w-10 shrink-0 items-center gap-0.5 font-bold text-slate-600">
                    {star} <StarRating value={1} size="xs" className="!gap-0" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="w-6 shrink-0 text-right font-bold text-slate-500">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      {error && !loading && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] font-semibold text-rose-700">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 font-black underline">
            <RotateCcw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}
      {allReviews.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
          <MessageSquareQuote className="h-4 w-4" /> No reviews yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {allReviews.map((review) => <ReviewCard key={review.id} review={review} />)}
        </div>
      )}
    </div>
  );
};
export default ProjectReviews;
