import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { ordersAPI } from '../services/api';
import { BRAND } from '../data/site';
import { 
  X, CheckCircle2, AlertCircle, Copy, Check, Upload, 
  Smartphone, ShieldCheck, ArrowRight, Clock, FileText, Loader2
} from 'lucide-react';
const PaymentModal = ({ isOpen, onClose, project }) => {
  const { user, settings } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Student details & QR code, 2: Submission confirmation
  const [formData, setFormData] = useState({
    studentName: user?.name || '',
    studentEmail: user?.email || '',
    studentPhone: user?.phone || '',
    transactionId: '',
    paymentMethod: 'Google Pay',
    notes: '',
  });
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  if (!isOpen || !project) return null;
  const upiId = settings.upi_id || BRAND.upiId;
  const upiPhone = settings.contact_phone || BRAND.phone;
  const payeeName = settings.upi_payee_name || BRAND.shortName;
  const amount = parseFloat(project.price || 0).toFixed(2);
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Project ${project.project_code}`)}`;
  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg('File size exceeds 15MB limit. Please upload a smaller image.');
        return;
      }
      setScreenshotFile(file);
      setScreenshotPreview(URL.createObjectURL(file));
      setErrorMsg('');
    }
  };
  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.studentName.trim() || !formData.studentEmail.trim() || !formData.studentPhone.trim()) {
      setErrorMsg('Please provide your complete name, email, and mobile number.');
      return;
    }
    if (!formData.transactionId.trim() || formData.transactionId.trim().length < 6) {
      setErrorMsg('Please enter a valid UPI Transaction ID / UTR number (at least 6 characters).');
      return;
    }
    if (!screenshotFile) {
      setErrorMsg('Please upload a screenshot of your successful Google Pay / UPI transaction.');
      return;
    }
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('projectId', project.id);
      payload.append('studentName', formData.studentName.trim());
      payload.append('studentEmail', formData.studentEmail.trim());
      payload.append('studentPhone', formData.studentPhone.trim());
      payload.append('transactionId', formData.transactionId.trim());
      payload.append('paymentMethod', formData.paymentMethod);
      payload.append('notes', formData.notes);
      payload.append('screenshot', screenshotFile);
      const res = await ordersAPI.checkout(payload);
      if (res.data.success) {
        setConfirmedOrder(res.data.order);
        setStep(2);
      } else {
        setErrorMsg(res.data.message || 'Payment submission failed.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Server error submitting payment receipt. Please verify details.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto animate-fadeIn font-sans">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto border border-slate-100">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-900 text-white p-5 flex justify-between items-center">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-accent-500 text-white tracking-wider">
                {project.project_code}
              </span>
              <span className="text-xs text-brand-200">IEEE {project.ieee_year || '2024'} Project Checkout</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-1 line-clamp-1">
              {project.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* Modal Body */}
        {step === 1 ? (
          <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Price Banner */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Total Payable Amount</p>
                <div className="flex items-baseline space-x-2">
                  <span className="text-2xl sm:text-3xl font-black text-brand-900">₹{parseFloat(project.price).toLocaleString()}</span>
                  {project.original_price && (
                    <span className="text-xs text-slate-400 line-through">₹{parseFloat(project.original_price).toLocaleString()}</span>
                  )}
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                    Instant Access
                  </span>
                </div>
              </div>
              <div className="text-xs text-slate-600 bg-white px-3 py-2 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px]">INCLUDES</span>
                <span className="font-semibold text-slate-700">Source Code + IEEE Paper + PPT + Setup Video</span>
              </div>
            </div>
            {/* Step 1 & 2: Payment Details with Dynamic QR Code */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center p-4 rounded-xl bg-gradient-to-br from-blue-50/60 to-indigo-50/60 border border-blue-100">
              {/* QR Code Container */}
              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl shadow-sm border border-slate-200 text-center">
                <p className="text-xs font-bold text-brand-900 mb-2 flex items-center">
                  <Smartphone className="w-3.5 h-3.5 text-accent-500 mr-1" />
                  Scan with Google Pay / Any UPI App
                </p>
                <div className="p-2.5 bg-white border-2 border-dashed border-brand-200 rounded-xl shadow-inner">
                  <QRCodeSVG 
                    value={upiUri} 
                    size={155}
                    level="M"
                    includeMargin={false}
                  />
                </div>
                <p className="text-[11px] font-bold text-brand-800 mt-2">
                  Amount: ₹{amount}
                </p>
                <span className="text-[10px] text-slate-400">
                  Pre-configured with Project {project.project_code}
                </span>
                <a
                  href={upiUri}
                  className="mt-2.5 inline-flex items-center space-x-1 text-xs font-semibold px-3 py-1 bg-brand-600 hover:bg-brand-700 text-white rounded-md md:hidden transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Tap to Pay on Mobile</span>
                </a>
              </div>
              {/* UPI ID & Number info */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    UPI ID (Google Pay / PhonePe)
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold bg-white px-3 py-2 rounded-lg border border-slate-300 text-slate-800 flex-1 truncate">
                      {upiId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="p-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors flex items-center justify-center"
                      title="Copy UPI ID"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  {copied && <span className="text-[10px] text-emerald-600 font-semibold">Copied to clipboard!</span>}
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800 flex items-center">
                    <Smartphone className="w-3.5 h-3.5 text-accent-500 mr-1" />
                    Payment Mobile: <span className="font-mono text-brand-700 ml-1">{upiPhone}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Payee Name: <strong className="text-slate-700">{payeeName}</strong>
                  </p>
                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                    Open Google Pay / PhonePe / Paytm → Pay to UPI ID or scan QR above.
                  </p>
                </div>
              </div>
            </div>
            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start space-x-2 text-xs text-red-700 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {/* Form: Student Details & UTR Submission */}
            <form onSubmit={handleSubmitPayment} className="space-y-4 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                Student & Transaction Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    placeholder="e.g. Arun Kumar"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.studentEmail}
                    onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
                    placeholder="student@example.com"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.studentPhone}
                    onChange={(e) => setFormData({ ...formData, studentPhone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none bg-white"
                  >
                    <option value="Google Pay">Google Pay (GPay)</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Paytm">Paytm</option>
                    <option value="UPI QR">UPI QR Code</option>
                    <option value="UPI ID">Other UPI App</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI Transaction ID / UTR Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.transactionId}
                    onChange={(e) => setFormData({ ...formData, transactionId: e.target.value })}
                    placeholder="e.g. 432156789012 (12-digit UTR)"
                    className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Found in your payment app transaction receipt</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Upload Payment Screenshot *
                </label>
                <div className="flex items-center space-x-3">
                  <label className="cursor-pointer inline-flex items-center space-x-2 px-3 py-2 border border-dashed border-slate-300 hover:border-brand-500 rounded-lg bg-slate-50 hover:bg-brand-50/50 text-xs font-medium text-slate-700 transition-colors">
                    <Upload className="w-4 h-4 text-brand-600" />
                    <span>{screenshotFile ? 'Change Screenshot' : 'Choose Receipt Screenshot (JPG/PNG)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {screenshotFile && (
                    <span className="text-xs text-emerald-700 font-medium truncate max-w-xs">
                      ✓ {screenshotFile.name}
                    </span>
                  )}
                </div>
                {screenshotPreview && (
                  <div className="mt-2 relative inline-block">
                    <img 
                      src={screenshotPreview} 
                      alt="Payment Screenshot Preview" 
                      className="h-20 w-auto rounded border border-slate-200 object-cover"
                    />
                  </div>
                )}
              </div>
              {/* Submit CTA */}
              <div className="pt-3 border-t border-slate-200 flex justify-end items-center space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md hover:shadow-lg disabled:opacity-50 flex items-center space-x-1.5 transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Order...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Submit Payment for Verification</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-6 sm:p-8 text-center space-y-5 animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-800">
                Payment Submitted Successfully!
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Thank you! Your payment details and transaction screenshot have been safely recorded in our database.
              </p>
            </div>
            {confirmedOrder && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 max-w-md mx-auto text-left text-xs space-y-2">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Order Number:</span>
                  <span className="font-mono font-bold text-brand-700">{confirmedOrder.orderNumber}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Project:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[200px]">{confirmedOrder.projectTitle}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">UTR / Transaction ID:</span>
                  <span className="font-mono text-slate-700">{confirmedOrder.transactionId}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Amount Paid:</span>
                  <span className="font-bold text-slate-800">₹{parseFloat(confirmedOrder.amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-1 items-center">
                  <span className="text-slate-500">Payment Status:</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                    <Clock className="w-3 h-3 mr-1" />
                    Pending Verification
                  </span>
                </div>
              </div>
            )}
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-800 max-w-md mx-auto flex items-start space-x-2 text-left">
              <Clock className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
              <div>
                <strong>Verification Timeline:</strong>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Our verification team confirms UTRs within 15–30 minutes during working hours. Once verified, you can immediately download the complete source code, base paper, and setup guides from your student dashboard.
                </p>
              </div>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
              <button
                onClick={() => {
                  onClose();
                  navigate('/student/dashboard');
                }}
                className="px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
              >
                <span>Go to My Orders & Dashboard</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs"
              >
                Close & Return
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default PaymentModal;