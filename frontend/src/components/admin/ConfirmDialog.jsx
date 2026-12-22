import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  requireReason = false,
  reasonLabel = 'Reason shown to the student',
  reasonPlaceholder = 'Explain why this payment was rejected...',
  onConfirm,
  onCancel,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!open) return null;

  const confirmTone = tone === 'success'
    ? 'bg-emerald-600 hover:bg-emerald-700'
    : 'bg-rose-600 hover:bg-rose-700';

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-brand-950/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-slate-100 p-5">
          <span className="rounded-xl bg-amber-50 p-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h3 className="text-sm font-black text-brand-900">{title}</h3>
            <p className="mt-1 text-xs leading-6 text-slate-600">{message}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {requireReason && (
          <div className="px-5 pt-4">
            <label className="label" htmlFor="confirm-reason">{reasonLabel}</label>
            <textarea
              id="confirm-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={reasonPlaceholder}
              className="input resize-none"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 p-5">
          <button type="button" onClick={onCancel} className="btn-outline !px-4 !py-2 text-xs">
            Cancel
          </button>
          <button
            type="button"
            disabled={requireReason && !reason.trim()}
            onClick={() => onConfirm(reason.trim())}
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${confirmTone}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
