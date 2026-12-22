import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { ordersAPI, projectsAPI } from '../services/api';
import ProjectThumb from '../components/ui/ProjectThumb';
import { BRAND } from '../data/site';
import { useDomains } from '../context/DomainContext';
import { getDomainsForProject } from '../data/domains';
import { clearPurchaseIntent } from '../utils/purchaseIntent';
import {
  AlertCircle, ArrowLeft, BadgeCheck, Calendar, Check, CheckCircle2,
  Clock, Copy, FileText, Info, Loader2, Lock, ShieldCheck, Smartphone,
  ShoppingBag, Tag, Upload, Wallet,
} from 'lucide-react';

const asList = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [value];
  } catch {
    return String(value).split(/\n|;/).map((item) => item.trim()).filter(Boolean);
  }
};

const Checkout = () => {
  const { identifier } = useParams();
  const navigate = useNavigate();
  const { user, settings } = useAuth();
  const { domains: catalogueDomains } = useDomains();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    transactionId: '',
    paymentMethod: 'Google Pay',
    notes: '',
  });
  const [screenshot, setScreenshot] = useState(null);
  const [preview, setPreview] = useState(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const submitLock = useRef(false);

  // The authoritative project (including its price) always comes from the API.
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const response = await projectsAPI.getDetails(identifier);
        if (!active) return;
        if (response.data?.success && response.data?.project) {
          setProject(response.data.project);
        } else {
          setLoadError('This project is not available in the current catalogue.');
        }
      } catch (error) {
        if (!active) return;
        setLoadError(
          error.response?.data?.message ||
          'Unable to load the project from the server. Please check your connection and try again.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [identifier]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const features = useMemo(() => asList(project?.key_features), [project]);
  const domains = useMemo(
    () => getDomainsForProject(project || {}, catalogueDomains),
    [project, catalogueDomains]
  );

  const upiId = settings.upi_id || BRAND.upiId;
  const upiPhone = settings.contact_phone || BRAND.phone;
  const payeeName = settings.upi_payee_name || BRAND.shortName;
  const amount = Number(project?.price || 0);
  const upiUri = project
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Project ${project.project_code}`)}`
    : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Receipt image must be smaller than 15 MB.');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setScreenshot(file);
    setPreview(URL.createObjectURL(file));
    setErrorMsg('');
  };

  const handleConfirm = async (event) => {
    event.preventDefault();
    if (submitLock.current || !project) return;

    if (form.transactionId.trim().length < 6) {
      setErrorMsg('Enter the UPI Transaction ID / UTR number from your payment receipt (minimum 6 characters).');
      return;
    }
    if (!screenshot) {
      setErrorMsg('Upload a screenshot of your UPI payment receipt so our team can verify it.');
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setErrorMsg('');

    const payload = new FormData();
    payload.append('projectId', project.id);
    payload.append('transactionId', form.transactionId.trim());
    payload.append('paymentMethod', form.paymentMethod);
    payload.append('notes', form.notes.trim());
    payload.append('screenshot', screenshot);

    try {
      const response = await ordersAPI.checkout(payload);
      const order = response.data?.order;
      if (response.data?.success && order?.orderNumber) {
        clearPurchaseIntent();
        navigate(`/order-confirmation/${encodeURIComponent(order.orderNumber)}`, {
          replace: true,
          state: { order },
        });
        return;
      }
      setErrorMsg(response.data?.message || 'We could not submit your order. Please try again.');
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
        'Server error submitting your order. Please verify your details and try again.'
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent-600" />
        <p className="text-xs font-semibold text-slate-500">Loading your secure checkout…</p>
      </div>
    );
  }

  const pageIntro = (
    <div className="mb-7">
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
        <Link to="/projects" className="hover:text-accent-700">Projects</Link>
        <span>/</span>
        <span className="text-brand-800">{project?.title || 'Checkout'}</span>
        <span>/</span>
        <span className="text-accent-700">Checkout</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow"><ShieldCheck className="h-3.5 w-3.5" /> Secure student checkout</span>
          <h1 className="section-title mt-3">Complete your purchase</h1>
          <p className="section-lead">
            Review the project details, pay through UPI, then submit your transaction reference for verification.
          </p>
        </div>
        <Link to="/projects" className="btn-outline !px-4 !py-2.5 text-xs">
          <ArrowLeft className="h-4 w-4" /> Continue browsing
        </Link>
      </div>
    </div>
  );

  if (loadError || !project) {
    return (
      <div className="container-page py-10">
        {pageIntro}
        <div className="surface mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black text-brand-900">Project unavailable</h2>
          <p className="mt-2 text-sm leading-7 text-slate-500">
            {loadError || 'The selected project could not be found.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/projects" className="btn-primary text-xs">Browse projects</Link>
            <button type="button" onClick={() => window.location.reload()} className="btn-outline text-xs">
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      {pageIntro}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Project details */}
          <section className="surface overflow-hidden">
            <ProjectThumb project={project} />
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-brand-900 px-2.5 py-1 font-mono text-[11px] font-black tracking-wider text-white">
                  {project.project_code}
                </span>
                <span className="chip"><BadgeCheck className="h-3.5 w-3.5 text-accent-500" /> IEEE {project.ieee_year || '2024'}</span>
                {domains[0] && <span className="chip">{domains[0].short}</span>}
                {project.category_name && <span className="chip">{project.category_name}</span>}
              </div>
              <h2 className="mt-4 text-xl font-black leading-snug text-brand-900 sm:text-2xl">{project.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {project.short_description || 'Complete IEEE project package with source code and documentation.'}
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Tag className="h-3.5 w-3.5" /> Technology stack
                  </p>
                  <p className="mt-2 text-xs leading-6 text-slate-700">{project.technology || 'Not specified'}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Calendar className="h-3.5 w-3.5" /> Project reference
                  </p>
                  <p className="mt-2 text-xs leading-6 text-slate-700">
                    ID #{project.id} · {project.project_code} · IEEE {project.ieee_year || '2024'}
                  </p>
                </div>
              </div>

              {features.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Selected project details</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {features.slice(0, 6).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-xs leading-6 text-slate-600">
                        <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" /> {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>

          {/* Student information */}
          <section className="surface p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="rounded-lg bg-accent-50 p-2 text-accent-700"><Wallet className="h-4 w-4" /></span>
              <div>
                <h3 className="text-sm font-black text-brand-900">Student information</h3>
                <p className="text-[11px] text-slate-500">Taken from your authenticated account — edit in your profile if needed.</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full name</p>
                <p className="mt-1 text-xs font-bold text-brand-800">{user?.name || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email address</p>
                <p className="mt-1 break-all text-xs font-bold text-brand-800">{user?.email || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mobile number</p>
                <p className="mt-1 text-xs font-bold text-brand-800">{user?.phone || 'Not provided'}</p>
              </div>
            </div>
          </section>

          {/* Payment + confirm */}
          <section className="surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-blue-50 p-2 text-blue-700"><Smartphone className="h-4 w-4" /></span>
                <div>
                  <h3 className="text-sm font-black text-brand-900">Pay with UPI</h3>
                  <p className="text-[11px] text-slate-500">Scan the QR code or pay to the UPI ID below.</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-black text-amber-800">
                <Clock className="h-3.5 w-3.5" /> Payment verified by admin
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="flex flex-col items-center rounded-xl border border-dashed border-brand-200 bg-white p-4 text-center">
                <p className="mb-2 text-[11px] font-bold text-brand-900">Scan with any UPI app</p>
                <div className="rounded-xl border-2 border-dashed border-brand-200 p-2.5">
                  <QRCodeSVG value={upiUri} size={150} level="M" />
                </div>
                <p className="mt-2 text-xs font-black text-brand-900">Amount: ₹{amount.toLocaleString('en-IN')}</p>
                <p className="mt-1 text-[10px] text-slate-400">Pre-filled for {project.project_code}</p>
                <a href={upiUri} className="btn-primary mt-3 !px-3 !py-2 text-[11px] md:hidden">
                  <Smartphone className="h-3.5 w-3.5" /> Pay on mobile
                </a>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="label">UPI ID</p>
                  <div className="flex gap-2">
                    <span className="min-w-0 flex-1 truncate rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-800">
                      {upiId}
                    </span>
                    <button type="button" onClick={handleCopy} className="btn-dark !px-3 !py-2" title="Copy UPI ID">
                      {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  {copied && <p className="mt-1 text-[10px] font-bold text-emerald-600">Copied to clipboard</p>}
                </div>
                <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600">
                  <p className="font-bold text-brand-900">Payee: {payeeName}</p>
                  <p>Payment mobile: <span className="font-mono text-brand-700">{upiPhone}</span></p>
                  <p className="text-[11px] leading-5 text-slate-500">
                    Use Google Pay, PhonePe, Paytm or any UPI app. Save the receipt — you will need its UTR below.
                  </p>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-[11px] leading-5 text-blue-800">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Your order is created as <strong>Pending</strong>. It is never marked paid automatically — an
                    administrator confirms the UPI transaction before access is granted.
                  </span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleConfirm} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Payment reference</h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="checkout-payment-method">Payment method</label>
                  <select
                    id="checkout-payment-method"
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="input"
                  >
                    <option>Google Pay</option>
                    <option>PhonePe</option>
                    <option>Paytm</option>
                    <option>UPI QR</option>
                    <option>UPI ID</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="checkout-utr">UPI Transaction ID / UTR *</label>
                  <input
                    id="checkout-utr"
                    type="text"
                    required
                    value={form.transactionId}
                    onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                    placeholder="e.g. 432156789012"
                    className="input font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="checkout-receipt">Payment receipt screenshot *</label>
                <label
                  htmlFor="checkout-receipt"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-accent-400 hover:bg-accent-50/60"
                >
                  <Upload className="h-4 w-4 text-brand-600" />
                  {screenshot ? 'Change receipt screenshot' : 'Choose JPG / PNG (max 15 MB)'}
                  <input id="checkout-receipt" type="file" accept="image/*" onChange={handleFile} className="hidden" />
                </label>
                {screenshot && <p className="mt-1.5 text-[11px] font-bold text-emerald-700">✓ {screenshot.name}</p>}
                {preview && (
                  <img src={preview} alt="Payment receipt preview" className="mt-2 h-24 w-auto rounded-lg border border-slate-200 object-cover" />
                )}
              </div>

              <div>
                <label className="label" htmlFor="checkout-notes">Notes (optional)</label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Anything our verification team should know"
                  className="input resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" /> Linked to your signed-in student account
                </p>
                <button type="submit" disabled={submitting} className="btn-primary min-w-[210px]">
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Submitting order…</>
                  ) : (
                    <><ShieldCheck className="h-4 w-4" /> Confirm Purchase</>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Order summary */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="surface overflow-hidden">
            <div className="bg-brand-900 px-5 py-4 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-brand-300">Order summary</p>
              <p className="mt-1 text-sm font-bold">{project.project_code}</p>
            </div>
            <div className="space-y-4 p-5">
              <div className="flex gap-3">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                  <ProjectThumb project={project} className="!aspect-auto !h-full !w-full" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-xs font-bold leading-5 text-brand-900">{project.title}</p>
                  <p className="mt-1 text-[10px] text-slate-400">ID #{project.id} · IEEE {project.ieee_year || '2024'}</p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Project package</span>
                  <span className="font-semibold text-slate-700">₹{amount.toLocaleString('en-IN')}</span>
                </div>
                {Number(project.original_price) > amount && (
                  <div className="flex justify-between text-slate-400">
                    <span>Original price</span>
                    <span className="line-through">₹{Number(project.original_price).toLocaleString('en-IN')}</span>
                  </div>
                )}
                {project.discount && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-emerald-800">
                      <span className="truncate">{project.discount.name}</span>
                      <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">
                        {Math.round(project.discount.percent)}% OFF
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-emerald-700">
                      <span>You save</span>
                      <span className="font-black">− ₹{Number(project.discount.amount || 0).toLocaleString('en-IN')}</span>
                    </div>
                    {project.discount.end_date && (
                      <p className="mt-1 text-[10px] text-emerald-700/70">Valid till {new Date(`${String(project.discount.end_date).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN')}</p>
                    )}
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Documentation & support</span>
                  <span className="font-semibold text-emerald-600">Included</span>
                </div>
              </div>

              <div className="flex items-end justify-between border-t border-slate-200 pt-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total payable</span>
                <span className="text-2xl font-black text-brand-900">₹{amount.toLocaleString('en-IN')}</span>
              </div>
              <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Price loaded securely from the server
              </p>

              <ul className="space-y-2 border-t border-slate-100 pt-4 text-[11px] text-slate-600">
                {['Executable source code', 'IEEE base paper reference', 'Project report & documentation', 'Installation guidance'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-accent-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="flex items-center gap-2 text-xs font-black text-emerald-900">
              <ShieldCheck className="h-4 w-4" /> Verified purchase flow
            </p>
            <p className="mt-2 text-[11px] leading-6 text-emerald-800">
              Orders are tied to your student account and verified by our team. Repeated submissions for the same
              project are safely grouped into one order.
            </p>
          </div>

          <Link to="/student/dashboard" className="btn-outline w-full text-xs">
            <ShoppingBag className="h-4 w-4" /> View my orders
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
