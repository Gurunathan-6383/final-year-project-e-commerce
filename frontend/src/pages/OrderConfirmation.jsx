import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ordersAPI } from '../services/api';
import ProjectThumb from '../components/ui/ProjectThumb';
import { clearPurchaseIntent } from '../utils/purchaseIntent';
import {
  AlertCircle, ArrowRight, BadgeCheck, Calendar, CheckCircle2, Clock,
  FileText, Loader2, Mail, Phone, ReceiptText, ShieldCheck, User, XCircle,
} from 'lucide-react';

const StatusBadge = ({ status }) => {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800">
        <CheckCircle2 className="h-4 w-4" /> Payment verified
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-black text-rose-800">
        <XCircle className="h-4 w-4" /> Payment rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800">
      <Clock className="h-4 w-4" /> Pending admin verification
    </span>
  );
};

const InfoRow = ({ label, value, icon: Icon }) => (
  <div className="flex items-start gap-3 border-b border-slate-100 py-3 last:border-0">
    {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 break-words text-xs font-bold text-brand-800">{value || '—'}</p>
    </div>
  </div>
);

const OrderConfirmation = () => {
  const { orderRef } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    clearPurchaseIntent();
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const response = await ordersAPI.getOrderDetails(orderRef);
        if (!active) return;
        if (response.data?.success && response.data?.order) {
          setOrder(response.data.order);
        } else {
          setErrorMsg(response.data?.message || 'We could not find that order.');
        }
      } catch (error) {
        if (!active) return;
        setErrorMsg(error.response?.data?.message || 'Unable to load your order right now. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [orderRef]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent-600" />
        <p className="text-xs font-semibold text-slate-500">Loading your order confirmation…</p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="container-page py-16 text-center">
        <div className="surface mx-auto max-w-lg p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="text-lg font-black text-brand-900">Order not found</h1>
          <p className="mt-2 text-sm leading-7 text-slate-500">
            {errorMsg || 'This order does not belong to your account or no longer exists.'}
          </p>
          <Link to="/student/dashboard" className="btn-primary mt-6 text-xs">Go to my dashboard</Link>
        </div>
      </div>
    );
  }

  const paymentStatus = order.payment_status || 'pending';
  const isPending = paymentStatus === 'pending';
  const originalAmount = Number(order.original_amount ?? order.originalAmount ?? order.amount ?? 0);
  const discountAmount = Number(order.discount_amount ?? order.discountAmount ?? 0);
  const discountName = order.discount_name || order.discountName || null;
  const discountPercent = Number(order.discount_percent ?? order.discountPercent ?? 0);
  const projectView = {
    title: order.project_title,
    project_code: order.project_code,
    image_url: order.image_url,
    technology: order.technology,
    ieee_year: order.ieee_year,
  };
  const orderDate = order.created_at
    ? new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-5xl">
        {/* Success header */}
        <div className="surface overflow-hidden">
          <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-900 px-6 py-8 text-center text-white sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 ring-4 ring-emerald-400/20">
              <ReceiptText className="h-8 w-8 text-emerald-300" />
            </div>
            <span className="eyebrow-light mt-4">Order received</span>
            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Thank you for your order!</h1>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-brand-200">
              Your purchase request has been recorded against your student account. Our verification team will
              confirm the UPI transaction shortly.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <StatusBadge status={paymentStatus} />
              <span className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-xs font-black tracking-wide">
                {order.order_number}
              </span>
            </div>
          </div>

          {paymentStatus === 'rejected' && (
            <div className="flex items-start gap-2 border-b border-rose-100 bg-rose-50 px-6 py-4 text-xs text-rose-800">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Payment rejected.</strong>{' '}
                {order.rejection_reason || 'Please contact support with your transaction receipt for assistance.'}
              </span>
            </div>
          )}
          {isPending && (
            <div className="flex items-start gap-2 border-b border-amber-100 bg-amber-50/70 px-6 py-4 text-xs text-amber-900">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>What happens next?</strong> Our team verifies UPI receipts during working hours (usually
                15–30 minutes). Once verified, the project files become available in your student dashboard.
                This order is <strong>not</strong> marked paid until that verification is complete.
              </span>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Project details */}
            <section className="surface overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2 className="flex items-center gap-2 text-sm font-black text-brand-900">
                  <BadgeCheck className="h-4 w-4 text-accent-600" /> Purchased project
                </h2>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-[190px_1fr] sm:p-6">
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <ProjectThumb project={projectView} />
                </div>
                <div>
                  <span className="rounded-lg bg-brand-900 px-2 py-1 font-mono text-[10px] font-black tracking-wider text-white">
                    {order.project_code}
                  </span>
                  <h3 className="mt-2 text-base font-black leading-snug text-brand-900">{order.project_title}</h3>
                  <p className="mt-2 text-xs leading-6 text-slate-600">
                    {order.short_description || 'Complete IEEE project package with source code and documentation.'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                    <span className="chip">ID #{order.project_id}</span>
                    <span className="chip">IEEE {order.ieee_year || '2024'}</span>
                    {order.technology && <span className="chip">{order.technology}</span>}
                  </div>
                </div>
              </div>
            </section>

            {/* Student & payment details */}
            <section className="surface p-5 sm:p-6">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-black text-brand-900">
                <ShieldCheck className="h-4 w-4 text-accent-600" /> Student & payment details
              </h2>
              <div className="grid gap-x-8 sm:grid-cols-2">
                <InfoRow label="Student name" value={order.student_name || user?.name} icon={User} />
                <InfoRow label="Email address" value={order.student_email || user?.email} icon={Mail} />
                <InfoRow label="Mobile number" value={order.student_phone || user?.phone} icon={Phone} />
                <InfoRow label="Order date" value={orderDate} icon={Calendar} />
                <InfoRow label="Payment method" value={order.payment_method} icon={FileText} />
                <InfoRow label="UTR / transaction ID" value={order.transaction_id} icon={ReceiptText} />
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="surface overflow-hidden">
              <div className="bg-brand-900 px-5 py-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-brand-300">Order summary</p>
                <p className="mt-1 font-mono text-sm font-bold">{order.order_number}</p>
              </div>
              <div className="space-y-3 p-5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Project amount</span>
                  <span className="font-semibold text-slate-700">₹{Number(order.amount || 0).toLocaleString('en-IN')}</span>
                </div>
                {discountAmount > 0 && (
                  <>
                    <div className="flex justify-between text-slate-400">
                      <span>Original price</span>
                      <span className="line-through">₹{originalAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                      <div className="flex items-center justify-between gap-2 font-bold text-emerald-800">
                        <span className="truncate">{discountName || 'Applied discount'}</span>
                        {discountPercent > 0 && <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">{Math.round(discountPercent)}% OFF</span>}
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] text-emerald-700">
                        <span>Discount saved</span>
                        <span className="font-black">− ₹{discountAmount.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Order status</span>
                  <span className="font-bold capitalize text-brand-800">{order.order_status || 'pending'}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Payment status</span>
                  <span className={`font-bold capitalize ${paymentStatus === 'verified' ? 'text-emerald-700' : paymentStatus === 'rejected' ? 'text-rose-700' : 'text-amber-700'}`}>
                    {paymentStatus}
                  </span>
                </div>
                <div className="flex items-end justify-between border-t border-slate-200 pt-3">
                  <span className="font-bold uppercase tracking-wider text-slate-500">Total</span>
                  <span className="text-2xl font-black text-brand-900">₹{Number(order.amount || 0).toLocaleString('en-IN')}</span>
                </div>
                {order.verified_at && (
                  <p className="text-[11px] text-slate-500">
                    Verified on {new Date(order.verified_at).toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </div>

            {order.screenshot_url && (
              <div className="surface p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Submitted receipt</p>
                <a href={order.screenshot_url} target="_blank" rel="noreferrer">
                  <img
                    src={order.screenshot_url}
                    alt="Submitted payment receipt"
                    className="h-32 w-full rounded-lg border border-slate-200 object-cover"
                  />
                </a>
              </div>
            )}

            <Link to="/student/dashboard" className="btn-primary w-full text-xs">
              Go to my dashboard <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/projects" className="btn-outline w-full text-xs">Browse more projects</Link>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
