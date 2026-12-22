import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageSquareQuote, Send, X } from 'lucide-react';
import { reviewsAPI } from '../services/api';
import StarRating from './StarRating';
const RATING_HINTS = {
  1: 'Poor — did not meet expectations',
  2: 'Fair — several issues',
  3: 'Good — met basic expectations',
  4: 'Very good — mostly satisfied',
  5: 'Excellent — highly recommended',
};
const ReviewForm = ({ projectId, projectTitle, review = null, onSuccess, onCancel }) => {
  const [rating, setRating] = useState(review?.rating || 0);
  const [feedback, setFeedback] = useState(review?.feedback || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const isEdit = Boolean(review?.id);
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!rating) {
      setError('Please choose a star rating first.');
      return;
    }
    if (feedback.trim().length < 5) {
      setError('Please write at least a few words of feedback (5 characters minimum).');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { rating, feedback: feedback.trim(), projectId };
      const response = isEdit
        ? await reviewsAPI.update(review.id, payload)
        : await reviewsAPI.submit(payload);
      const message = response.data?.message
        || (isEdit
          ? 'Your review has been updated and is awaiting admin approval.'
          : 'Thanks for submitting your review!');
      setSuccess(message);
      onSuccess?.(message, response.data?.review, isEdit);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to submit your review right now.');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
        <span className="rounded-xl bg-amber-50 p-2 text-amber-600">
          <MessageSquareQuote className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-black text-brand-900">
            {isEdit ? 'Edit your review' : 'Write a review'}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-slate-500">
            {projectTitle || 'This project'} · Only verified purchasers can review. New and edited reviews are reviewed by our admin team before they appear publicly.
          </p>
        </div>
        {onCancel && (
          <button type="button" onClick={onCancel} className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close review form">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] font-semibold text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] font-bold text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span>{success}</span>
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-[11px] font-bold text-slate-700">Your rating <span className="text-rose-500">*</span></label>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
          <StarRating value={rating} onChange={setRating} interactive size="lg" label="Select a rating from 1 to 5 stars" />
          {rating > 0 && <span className="text-[11px] font-bold text-amber-700">{RATING_HINTS[rating]}</span>}
        </div>
      </div>
      <div>
        <label htmlFor="review-feedback" className="mb-1.5 block text-[11px] font-bold text-slate-700">
          Your feedback <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="review-feedback"
          rows={5}
          maxLength={2000}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          placeholder="What did you like about this project? Was the source code complete and easy to understand? Would you recommend it to other students?"
          className="input resize-y text-xs leading-6"
          disabled={submitting || Boolean(success)}
        />
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>Minimum 5 characters</span>
          <span>{feedback.length}/2000</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!success && (
          <button type="submit" disabled={submitting} className="btn-primary !py-2.5 text-xs disabled:opacity-60">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? 'Submitting...' : isEdit ? 'Update review' : 'Submit review'}
          </button>
        )}
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-outline !py-2.5 text-xs">
            {success ? 'Done' : 'Cancel'}
          </button>
        )}
      </div>
    </form>
  );
};
export default ReviewForm;
