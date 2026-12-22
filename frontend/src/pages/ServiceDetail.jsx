import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { servicesAPI, enquiriesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BRAND } from '../data/site';
import { findFallbackService, normalizeService } from '../data/services';
import { 
  Code2, GraduationCap, FolderGit2, CheckCircle2, 
  ArrowRight, Phone, Mail, Send, CheckCircle, 
  AlertCircle, ChevronRight, Loader2, Sparkles 
} from 'lucide-react';

const iconMap = {
  Code: Code2,
  GraduationCap: GraduationCap,
  FolderGit2: FolderGit2,
};

const ServiceDetail = () => {
  const { slug } = useParams();
  const { settings } = useAuth();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  // Enquiry form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchService = async () => {
      setLoading(true);
      try {
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Service request timed out')), 6000)
        );
        const res = await Promise.race([servicesAPI.getBySlug(slug), timeout]);
        setService(
          res.data?.success && res.data.service
            ? normalizeService(res.data.service)
            : findFallbackService(slug)
        );
      } catch (err) {
        console.warn('Service loaded from offline catalogue:', err?.message);
        setService(findFallbackService(slug));
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name || !form.email || !form.phone || !form.message) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await enquiriesAPI.submitContact({
        name: form.name,
        email: form.email,
        phone: form.phone,
        subject: `Service Enquiry: ${service.title}`,
        message: form.message,
      });

      if (res.data.success) {
        setSubmitSuccess(true);
        setForm({ name: '', email: '', phone: '', message: '' });
      }
    } catch (err) {
      setErrorMsg('Error submitting enquiry. Please contact us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4 font-sans">
        <h2 className="text-xl font-bold">Service Not Found</h2>
        <Link to="/" className="text-brand-600 font-semibold text-xs">Return Home</Link>
      </div>
    );
  }

  const IconComponent = iconMap[service.icon] || Code2;

  return (
    <div className="font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-semibold">{service.title}</span>
      </nav>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-brand-900 to-slate-900 text-white rounded-3xl p-6 sm:p-12 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-accent-400">
            <IconComponent className="w-7 h-7" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-accent-400">
            Professional Enterprise Division
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {service.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {service.tagline || service.short_description}
          </p>
        </div>
      </div>

      {/* Grid: Service Description & Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left 2 Cols: Full Description & Features */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">
              Overview & Technical Capabilities
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {service.full_description}
            </p>

            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-base font-bold text-slate-900 mb-4">
                What We Provide Under {service.title}:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {service.features && service.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start space-x-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs font-semibold text-slate-800">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* If S3 Project Assistance, add direct link to catalog */}
            {service.slug === 's3-project-assistance' && (
              <div className="p-4 bg-brand-50 border border-brand-200 rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-brand-900">Explore Our Full IEEE Project Catalog</h4>
                  <p className="text-[11px] text-brand-700">Check codes, base papers, and instant UPI checkout.</p>
                </div>
                <Link
                  to="/projects"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-xs shadow shrink-0"
                >
                  Browse Projects
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Service Direct Consultation Form */}
        <div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md space-y-5 sticky top-28">
            <div>
              <span className="text-[11px] font-bold text-accent-600 uppercase tracking-wider block">
                Instant Consultation
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-1">
                Consult an S3 Specialist
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Share your requirements. We respond within 2 hours with estimates or guidance.
              </p>
            </div>

            {submitSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-xs text-emerald-800">Enquiry Submitted!</h4>
                <p className="text-[11px] text-emerald-700">
                  Thank you! Our technical advisor will call or email you shortly.
                </p>
                <button
                  onClick={() => setSubmitSuccess(false)}
                  className="text-xs font-bold text-brand-600 underline mt-2"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                {errorMsg && (
                  <div className="p-2.5 rounded bg-red-50 text-red-700 border border-red-200 text-[11px]">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Arun Kumar"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="student@example.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="97893-39435"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Requirement / Details *</label>
                  <textarea
                    rows={3}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Briefly describe what software or project assistance you need..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white font-bold text-xs shadow-md disabled:opacity-50 flex items-center justify-center space-x-1 transition-all"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Free Consultation Request</span>
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-500">
              <p className="flex items-center">
                <Phone className="w-3.5 h-3.5 text-accent-500 mr-1.5" />
                <span>Direct Hotline: <strong>{settings.contact_phone || BRAND.phone}</strong></span>
              </p>
              <p className="flex items-center">
                <Mail className="w-3.5 h-3.5 text-brand-500 mr-1.5" />
                <span>{settings.contact_email || BRAND.email}</span>
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ServiceDetail;
